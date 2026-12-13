package com.sliceofenglish.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativeTtsPlugin.class);
        registerPlugin(EdgeTtsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
