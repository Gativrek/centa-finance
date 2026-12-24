package app.centa.finance;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginHandle;
import ee.forgr.capacitor.social.login.GoogleProvider;
import ee.forgr.capacitor.social.login.ModifiedMainActivityForSocialLoginPlugin;
import ee.forgr.capacitor.social.login.SocialLoginPlugin;

// implements ModifiedMainActivityForSocialLoginPlugin: required by
// @capgo/capacitor-social-login before it will accept extra OAuth scopes
// (Drive backup). Google's authorization consent delivers its result to this
// activity, which must forward it to the plugin — see onActivityResult below.
public class MainActivity extends BridgeActivity implements ModifiedMainActivityForSocialLoginPlugin {

    // Launch colours = the light theme in style.css (:root --bg / --nav-bg).
    // Once the web app boots, SystemBars recolours the bars for the active theme.
    private static final int COLOR_BG      = 0xFFF6F7F9; // status bar background
    private static final int COLOR_SURFACE = 0xFFFFFFFF; // nav bar background

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Register custom plugins before the bridge initializes them.
        registerPlugin(FileSaver.class);
        registerPlugin(SystemBars.class);
        registerPlugin(FolderCopyPlugin.class);

        // ⚠️  MUST come before super.onCreate() so the window flag is set
        //     before Capacitor configures the WebView.
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        super.onCreate(savedInstanceState);

        // Back button: let the web app go back first (close a sheet, previous screen).
        // core.js centaBack() returns false only on Home, where Android leaves the app.
        // Without this, Android's default closes the app on every back press.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = getBridge() == null ? null : getBridge().getWebView();
                if (webView == null) { leaveApp(this); return; }
                webView.evaluateJavascript(
                    "(typeof centaBack === 'function' && centaBack()) ? 1 : 0",
                    value -> { if (!"1".equals(value)) leaveApp(this); });
            }
        });

        // Colour the bars to match the app theme
        getWindow().setStatusBarColor(COLOR_BG);
        getWindow().setNavigationBarColor(COLOR_SURFACE);

        // Dark icons on the light launch bars (SystemBars flips them for dark theme)
        WindowInsetsControllerCompat ctrl = WindowCompat.getInsetsController(
                getWindow(), getWindow().getDecorView());
        ctrl.setAppearanceLightStatusBars(true);
        ctrl.setAppearanceLightNavigationBars(true);

        // Key insight from Android WebView team docs:
        // Padding must go on the PARENT CONTAINER (android.R.id.content),
        // NOT on the WebView itself — the WebView ignores external setPadding()
        // because its renderer controls layout from the inside out.
        View container = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(container, (view, windowInsets) -> {
            int types = WindowInsetsCompat.Type.systemBars()
                      | WindowInsetsCompat.Type.displayCutout();
            Insets insets = windowInsets.getInsets(types);

            // Push content away from both system bars
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom);

            // Zero out handled types (not CONSUMED) so the WebView's own
            // inset handling doesn't double-pad on top of what we already applied
            return new WindowInsetsCompat.Builder(windowInsets)
                    .setInsets(types, Insets.NONE)
                    .build();
        });
    }

    // Hand the back press to Android's default (moves the app to the background).
    private void leaveApp(OnBackPressedCallback callback) {
        callback.setEnabled(false);
        getOnBackPressedDispatcher().onBackPressed();
        callback.setEnabled(true);
    }

    // Forward Google authorization results (Drive scope consent) to the plugin.
    @Override
    public void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);

        if (requestCode >= GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MIN
                && requestCode < GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MAX) {
            PluginHandle pluginHandle = getBridge().getPlugin("SocialLogin");
            if (pluginHandle == null) return;
            Plugin plugin = pluginHandle.getInstance();
            if (!(plugin instanceof SocialLoginPlugin)) return;
            ((SocialLoginPlugin) plugin).handleGoogleLoginIntent(requestCode, data);
        }
    }

    // Marker method proving this activity was modified for the plugin.
    @Override
    public void IHaveModifiedTheMainActivityForTheUseWithSocialLoginPlugin() {}
}
