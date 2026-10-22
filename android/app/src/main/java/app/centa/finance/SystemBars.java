package app.centa.finance;

import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.LayerDrawable;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Custom plugin: recolours the Android status + navigation bars to match the
// app's light/dark theme at runtime. Called from settings.js (syncSystemBars)
// whenever the theme is applied. Colours come in as "#rrggbb" CSS tokens.
@CapacitorPlugin(name = "SystemBars")
public class SystemBars extends Plugin {

    @PluginMethod
    public void setColors(PluginCall call) {
        String status = call.getString("status", "#f6f7f9");
        String nav = call.getString("nav", status);
        boolean darkTheme = Boolean.TRUE.equals(call.getBoolean("dark", false));
        // The status bar can sit over a darker/lighter block than the theme (Home band).
        boolean statusDark = Boolean.TRUE.equals(call.getBoolean("statusDark", darkTheme));

        getActivity().runOnUiThread(() -> {
            try {
                Window w = getActivity().getWindow();
                View decor = w.getDecorView();
                int statusColor = Color.parseColor(status);
                int navColor = Color.parseColor(nav);
                w.setStatusBarColor(statusColor);
                w.setNavigationBarColor(navColor);
                // Edge-to-edge: the area behind the bars shows the decor view (setStatusBarColor
                // is ignored on newer Android), so paint it: status colour in the top inset,
                // nav colour everywhere else.
                int top = 0;
                WindowInsetsCompat insets = ViewCompat.getRootWindowInsets(decor);
                if (insets != null) top = insets.getInsets(WindowInsetsCompat.Type.statusBars()).top;
                if (top > 0 && statusColor != navColor) {
                    LayerDrawable bg = new LayerDrawable(new Drawable[] { new ColorDrawable(navColor), new ColorDrawable(statusColor) });
                    bg.setLayerGravity(1, Gravity.TOP | Gravity.FILL_HORIZONTAL);
                    bg.setLayerHeight(1, top);
                    decor.setBackground(bg);
                } else {
                    decor.setBackgroundColor(navColor);
                }

                // Light background → dark bar icons; dark background → light icons.
                WindowInsetsControllerCompat ctrl = WindowCompat.getInsetsController(w, decor);
                ctrl.setAppearanceLightStatusBars(!statusDark);
                ctrl.setAppearanceLightNavigationBars(!darkTheme);
                call.resolve();
            } catch (IllegalArgumentException e) {
                call.reject("Bad colour: " + e.getMessage());
            }
        });
    }
}
