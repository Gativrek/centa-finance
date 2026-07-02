package com.yourname.financetracker;

import androidx.annotation.NonNull;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;

import java.util.Collections;
import java.util.List;

// Direct Google Play Billing for the one-time non-consumable `centa_pro`.
// No third party, no server: entitlement is read locally from Play (queryPurchases).
// CRITICAL: a PURCHASED purchase must be acknowledged within 3 days or Google
// auto-refunds it — handlePurchase() does that.
@CapacitorPlugin(name = "Billing")
public class Billing extends Plugin implements PurchasesUpdatedListener {

    private static final String PRODUCT_ID = "centa_pro";
    private BillingClient billingClient;
    private ProductDetails productDetails;
    private PluginCall pendingPurchaseCall;

    @Override
    public void load() {
        billingClient = BillingClient.newBuilder(getContext())
            .setListener(this)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .build();
    }

    // Connect (if needed), then run onReady. Rejects failCall if billing is unavailable.
    private void connect(Runnable onReady, PluginCall failCall) {
        if (billingClient.isReady()) { onReady.run(); return; }
        billingClient.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(@NonNull BillingResult r) {
                if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) onReady.run();
                else if (failCall != null) failCall.reject("billing-unavailable-" + r.getResponseCode());
            }
            @Override public void onBillingServiceDisconnected() { /* reconnect lazily on next call */ }
        });
    }

    @PluginMethod
    public void initialize(PluginCall call) {
        connect(() -> queryProduct(call), call);
    }

    private void queryProduct(PluginCall call) {
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
            .setProductList(Collections.singletonList(
                QueryProductDetailsParams.Product.newBuilder()
                    .setProductId(PRODUCT_ID)
                    .setProductType(BillingClient.ProductType.INAPP)
                    .build()))
            .build();
        billingClient.queryProductDetailsAsync(params, (result, list) -> {
            JSObject ret = new JSObject();
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && list != null && !list.isEmpty()) {
                productDetails = list.get(0);
                ProductDetails.OneTimePurchaseOfferDetails offer = productDetails.getOneTimePurchaseOfferDetails();
                ret.put("available", true);
                ret.put("price", offer != null ? offer.getFormattedPrice() : "");
            } else {
                ret.put("available", false);
                ret.put("price", "");
            }
            call.resolve(ret);
        });
    }

    @PluginMethod
    public void getPrice(PluginCall call) {
        JSObject ret = new JSObject();
        ProductDetails.OneTimePurchaseOfferDetails offer = productDetails != null ? productDetails.getOneTimePurchaseOfferDetails() : null;
        ret.put("price", offer != null ? offer.getFormattedPrice() : "");
        call.resolve(ret);
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        if (productDetails == null) { call.reject("product-not-loaded"); return; }
        pendingPurchaseCall = call;
        BillingFlowParams.ProductDetailsParams pdp = BillingFlowParams.ProductDetailsParams.newBuilder()
            .setProductDetails(productDetails)
            .build();
        BillingFlowParams flow = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(Collections.singletonList(pdp))
            .build();
        BillingResult r = billingClient.launchBillingFlow(getActivity(), flow);
        if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) {
            pendingPurchaseCall = null;
            call.reject("launch-failed-" + r.getResponseCode());
        }
        // otherwise the result arrives in onPurchasesUpdated()
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult result, List<Purchase> purchases) {
        int code = result.getResponseCode();
        if (code == BillingClient.BillingResponseCode.OK && purchases != null) {
            for (Purchase p : purchases) handlePurchase(p);
            if (pendingPurchaseCall != null) { resolveOwned(pendingPurchaseCall); pendingPurchaseCall = null; }
        } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            if (pendingPurchaseCall != null) { resolveOwned(pendingPurchaseCall); pendingPurchaseCall = null; }
        } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            if (pendingPurchaseCall != null) { pendingPurchaseCall.reject("canceled"); pendingPurchaseCall = null; }
        } else {
            if (pendingPurchaseCall != null) { pendingPurchaseCall.reject("purchase-failed-" + code); pendingPurchaseCall = null; }
        }
    }

    // Acknowledge any PURCHASED-but-unacknowledged purchase (else Google auto-refunds after 3 days).
    private void handlePurchase(Purchase p) {
        if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED && !p.isAcknowledged()) {
            AcknowledgePurchaseParams ack = AcknowledgePurchaseParams.newBuilder()
                .setPurchaseToken(p.getPurchaseToken())
                .build();
            billingClient.acknowledgePurchase(ack, r -> { /* best-effort */ });
        }
    }

    private boolean ownsPro(List<Purchase> purchases) {
        if (purchases == null) return false;
        for (Purchase p : purchases) {
            if (p.getProducts().contains(PRODUCT_ID) && p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) return true;
        }
        return false;
    }

    @PluginMethod
    public void queryOwned(PluginCall call) {
        connect(() -> {
            QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
                .setProductType(BillingClient.ProductType.INAPP)
                .build();
            billingClient.queryPurchasesAsync(params, (result, purchases) -> {
                if (purchases != null) for (Purchase p : purchases) handlePurchase(p);
                JSObject ret = new JSObject();
                ret.put("owned", ownsPro(purchases));
                call.resolve(ret);
            });
        }, call);
    }

    private void resolveOwned(PluginCall call) {
        QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.INAPP)
            .build();
        billingClient.queryPurchasesAsync(params, (result, purchases) -> {
            JSObject ret = new JSObject();
            ret.put("owned", ownsPro(purchases));
            call.resolve(ret);
        });
    }
}
