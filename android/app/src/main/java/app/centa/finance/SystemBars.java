package app.centa.finance;

import android.graphics.Color;
import android.view.Window;
import androidx.core.view.WindowCompat;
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

        getActivity().runOnUiThread(() -> {
            try {
                Window w = getActivity().getWindow();
                int statusColor = Color.parseColor(status);
                int navColor = Color.parseColor(nav);
                w.setStatusBarColor(statusColor);
                w.setNavigationBarColor(navColor);
                // Edge-to-edge: the area behind the bars shows the decor view, so
                // paint it too (setStatusBarColor is ignored on newer Android).
                w.getDecorView().setBackgroundColor(navColor);

                // Light theme → dark bar icons; dark theme → light icons.
                WindowInsetsControllerCompat ctrl = WindowCompat.getInsetsController(w, w.getDecorView());
                ctrl.setAppearanceLightStatusBars(!darkTheme);
                ctrl.setAppearanceLightNavigationBars(!darkTheme);
                call.resolve();
            } catch (IllegalArgumentException e) {
                call.reject("Bad colour: " + e.getMessage());
            }
        });
    }
}
