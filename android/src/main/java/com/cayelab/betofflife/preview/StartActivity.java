package com.cayelab.betofflife.preview;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.util.Locale;

/**
 * Recovery preview: keep a native screen alive instead of delegating the
 * Activity lifecycle to the TWA launcher on an unverified shared origin.
 * Only the fixed public HTTPS address is ever passed to the browser.
 */
public final class StartActivity extends Activity {
    private static final String PUBLIC_URL = "https://caye2404.github.io/betofflife/";
    private TextView status;

    private String text(String es, String en, String pt) {
        String language = Locale.getDefault().getLanguage();
        if ("es".equals(language)) return es;
        if ("pt".equals(language)) return pt;
        return en;
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        panel.setPadding(dp(24), dp(32), dp(24), dp(32));
        panel.setBackgroundColor(Color.rgb(244, 250, 247));

        TextView heading = new TextView(this);
        heading.setText("BetOffLife");
        heading.setTextSize(32);
        heading.setTextColor(Color.rgb(17, 65, 55));
        heading.setGravity(Gravity.CENTER);
        panel.addView(heading);

        TextView explanation = new TextView(this);
        explanation.setText(text(
            "Versión de prueba · Abrí la aplicación web gratuita en tu navegador. No necesitás una cuenta.",
            "Preview · Open the free web app in your browser. No account required.",
            "Versão de teste · Abra o aplicativo web gratuito no navegador. Não é necessário ter conta."));
        explanation.setTextColor(Color.rgb(28, 49, 43));
        explanation.setTextSize(17);
        explanation.setGravity(Gravity.CENTER);
        explanation.setPadding(0, dp(18), 0, dp(18));
        panel.addView(explanation);

        Button open = new Button(this);
        open.setText(text("Abrir BetOffLife", "Open BetOffLife", "Abrir BetOffLife"));
        open.setMinHeight(dp(56));
        open.setAllCaps(false);
        open.setOnClickListener(view -> openWeb());
        panel.addView(open, new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        status = new TextView(this);
        status.setTextColor(Color.rgb(28, 49, 43));
        status.setTextSize(16);
        status.setGravity(Gravity.CENTER);
        status.setPadding(0, dp(16), 0, 0);
        status.setAccessibilityLiveRegion(TextView.ACCESSIBILITY_LIVE_REGION_POLITE);
        status.setText(text(
            "Si no se abre, podés volver a intentarlo. Tu progreso no se modifica.",
            "If it does not open, you can try again. Your progress is not modified.",
            "Se não abrir, tente novamente. Seu progresso não é alterado."));
        panel.addView(status);
        scroll.addView(panel);
        setContentView(scroll);
    }

    private void openWeb() {
        Intent browser = new Intent(Intent.ACTION_VIEW, Uri.parse(PUBLIC_URL));
        browser.addCategory(Intent.CATEGORY_BROWSABLE);
        try {
            startActivity(browser);
            status.setText(text(
                "Si volviste del navegador, podés abrir BetOffLife otra vez.",
                "If you returned from the browser, you can open BetOffLife again.",
                "Se voltou do navegador, abra BetOffLife novamente."));
        } catch (ActivityNotFoundException | SecurityException error) {
            status.setText(text(
                "No se pudo abrir un navegador. Habilitá o actualizá tu navegador y volvé a intentar. También podés abrir: ",
                "Could not open a browser. Enable or update your browser and try again. You can also open: ",
                "Não foi possível abrir um navegador. Ative ou atualize o navegador e tente novamente. Você também pode abrir: ")
                + PUBLIC_URL);
        }
    }
}
