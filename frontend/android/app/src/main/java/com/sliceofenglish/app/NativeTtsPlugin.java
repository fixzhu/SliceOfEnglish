package com.sliceofenglish.app;

import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@CapacitorPlugin(name = "NativeTts")
public class NativeTtsPlugin extends Plugin implements TextToSpeech.OnInitListener {
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private boolean ttsInitFailed = false;
    private PluginCall pendingSpeakCall;
    private String activeUtteranceId;
    private final List<Voice> englishVoices = new ArrayList<>();

    @Override
    public void load() {
        super.load();
        initTts();
    }

    private void initTts() {
        if (tts != null) return;
        ttsReady = false;
        ttsInitFailed = false;
        tts = new TextToSpeech(getContext().getApplicationContext(), this);
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String utteranceId) {
                // no-op
            }

            @Override
            public void onDone(String utteranceId) {
                finishCall(utteranceId, null);
            }

            @Override
            public void onError(String utteranceId) {
                finishCall(utteranceId, "Android TTS playback error");
            }

            @Override
            public void onStop(String utteranceId, boolean interrupted) {
                finishCall(utteranceId, null);
            }
        });
    }

    @Override
    public void onInit(int status) {
        if (status == TextToSpeech.SUCCESS && tts != null) {
            tts.setLanguage(Locale.US);
            refreshEnglishVoices();
            ttsReady = true;
            ttsInitFailed = false;
        } else {
            ttsReady = false;
            ttsInitFailed = true;
        }
    }

    private void refreshEnglishVoices() {
        englishVoices.clear();
        if (tts == null) return;
        try {
            Set<Voice> voices = tts.getVoices();
            if (voices == null) return;
            for (Voice v : voices) {
                if (v != null && v.getLocale() != null && "en".equalsIgnoreCase(v.getLocale().getLanguage())) {
                    if (!v.isNetworkConnectionRequired()) {
                        englishVoices.add(v);
                    }
                }
            }
            if (englishVoices.isEmpty()) {
                for (Voice v : voices) {
                    if (v != null && v.getLocale() != null && "en".equalsIgnoreCase(v.getLocale().getLanguage())) {
                        englishVoices.add(v);
                    }
                }
            }
            englishVoices.sort(Comparator.comparing(Voice::getName));
        } catch (Exception ignored) {
            // Device TTS engine may not expose voice list
        }
    }

    private synchronized void finishCall(String utteranceId, String errorMsg) {
        if (pendingSpeakCall == null) return;
        if (activeUtteranceId != null && !activeUtteranceId.equals(utteranceId)) {
            return;
        }
        PluginCall call = pendingSpeakCall;
        pendingSpeakCall = null;
        activeUtteranceId = null;
        if (errorMsg != null) {
            call.reject(errorMsg);
        } else {
            call.resolve();
        }
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "").trim();
        if (text.isEmpty()) {
            call.resolve();
            return;
        }

        if (tts == null) {
            initTts();
        }

        if (ttsInitFailed) {
            call.reject("Android TTS engine failed to initialize");
            return;
        }

        float rate = call.getFloat("rate", 1.0f);
        float pitch = call.getFloat("pitch", 1.0f);
        int voiceIndex = call.getInt("voiceIndex", 0);

        // Wait briefly if TTS engine is still binding asynchronously on cold start
        if (!ttsReady) {
            getBridge().execute(() -> {
                for (int i = 0; i < 20 && !ttsReady && !ttsInitFailed; i++) {
                    try {
                        Thread.sleep(100);
                    } catch (InterruptedException ignored) {
                        break;
                    }
                }
                if (!ttsReady) {
                    call.reject("Android TTS engine not ready");
                    return;
                }
                dispatchSpeak(call, text, rate, pitch, voiceIndex);
            });
            return;
        }

        dispatchSpeak(call, text, rate, pitch, voiceIndex);
    }

    private synchronized void dispatchSpeak(
        PluginCall call,
        String text,
        float rate,
        float pitch,
        int voiceIndex
    ) {
        if (tts == null) {
            call.reject("TTS unavailable");
            return;
        }
        if (pendingSpeakCall != null) {
            PluginCall prev = pendingSpeakCall;
            pendingSpeakCall = null;
            activeUtteranceId = null;
            tts.stop();
            prev.resolve();
        }

        if (!englishVoices.isEmpty()) {
            Voice chosen = englishVoices.get(Math.abs(voiceIndex) % englishVoices.size());
            try {
                tts.setVoice(chosen);
            } catch (Exception ignored) {
                tts.setLanguage(Locale.US);
            }
        } else {
            tts.setLanguage(Locale.US);
        }

        tts.setSpeechRate(Math.max(0.5f, Math.min(2.0f, rate)));
        tts.setPitch(Math.max(0.6f, Math.min(1.5f, pitch)));

        String utteranceId = UUID.randomUUID().toString();
        pendingSpeakCall = call;
        activeUtteranceId = utteranceId;

        int res = tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, utteranceId);
        if (res != TextToSpeech.SUCCESS) {
            pendingSpeakCall = null;
            activeUtteranceId = null;
            call.reject("Failed to queue TTS utterance");
        }
    }

    @PluginMethod
    public synchronized void stop(PluginCall call) {
        if (tts != null) {
            tts.stop();
        }
        if (pendingSpeakCall != null) {
            PluginCall prev = pendingSpeakCall;
            pendingSpeakCall = null;
            activeUtteranceId = null;
            prev.resolve();
        }
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
            tts = null;
        }
        ttsReady = false;
        super.handleOnDestroy();
    }
}
