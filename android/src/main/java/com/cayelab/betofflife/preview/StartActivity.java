package com.cayelab.betofflife.preview;

import android.content.Intent;
import android.os.Bundle;
import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** Never forward URLs, custom headers or extras from other apps to the browser. */
public final class StartActivity extends LauncherActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        setIntent(new Intent(Intent.ACTION_MAIN));
        super.onCreate(savedInstanceState);
    }
}
