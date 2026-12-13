package com.sliceofenglish.app;

import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.WebSocket;
import okhttp3.WebSocketListener;
import okio.ByteString;

@CapacitorPlugin(name = "EdgeTts")
public class EdgeTtsPlugin extends Plugin {
    private static final String TRUSTED_CLIENT_TOKEN = "6A5AA1D4EAFF4E9FB37E23D68491D6F4";
    private static final String WSS_BASE =
        "wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken="
            + TRUSTED_CLIENT_TOKEN;
    private static final String SEC_MS_GEC_VERSION = "2-143.0.3650.75";
    private static final String USER_AGENT =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0";

    private final OkHttpClient httpClient = new OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
        .writeTimeout(15, TimeUnit.SECONDS)
        .build();

    private final ExecutorService executor = Executors.newCachedThreadPool();

    @Override
    public void load() {
        super.load();
        // Reclaim legacy native disk cache so frontend IndexedDB is the single source of truth
        executor.execute(() -> {
            File legacyDir = new File(getContext().getCacheDir(), "edge_tts");
            if (legacyDir.exists()) {
                deleteRecursive(legacyDir);
            }
        });
    }

    private static void deleteRecursive(File target) {
        File[] children = target.listFiles();
        if (children != null) {
            for (File child : children) {
                deleteRecursive(child);
            }
        }
        target.delete();
    }

    @PluginMethod
    public void synthesize(PluginCall call) {
        String text = call.getString("text", "").trim();
        if (text.isEmpty()) {
            call.reject("TTS text cannot be empty");
            return;
        }
        String voice = call.getString("voice", "en-US-AvaMultilingualNeural").trim();
        if (voice.isEmpty()) voice = "en-US-AvaMultilingualNeural";
        String pitch = call.getString("pitch", "+0Hz").trim();
        if (pitch.isEmpty()) pitch = "+0Hz";
        String rate = call.getString("rate", "+0%").trim();
        if (rate.isEmpty()) rate = "+0%";

        final String finalVoice = voice;
        final String finalPitch = pitch;
        final String finalRate = rate;

        executor.execute(() -> {
            try {
                byte[] mp3Bytes = fetchWithSkewRetry(text, finalVoice, finalPitch, finalRate);
                JSObject ret = new JSObject();
                ret.put("base64", Base64.encodeToString(mp3Bytes, Base64.NO_WRAP));
                ret.put("cached", false);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Edge-TTS 合成失败: " + e.getMessage());
            }
        });
    }

    private byte[] fetchWithSkewRetry(String text, String voice, String pitch, String rate) throws Exception {
        try {
            return fetchOnce(text, voice, pitch, rate);
        } catch (ClockSkewRetryException retryEx) {
            if (EdgeTtsDrm.adjustClockSkewFromDateHeader(retryEx.dateHeader)) {
                return fetchOnce(text, voice, pitch, rate);
            }
            throw retryEx;
        }
    }

    private byte[] fetchOnce(String text, String voice, String pitch, String rate) throws Exception {
        String connId = UUID.randomUUID().toString().replace("-", "");
        String url = WSS_BASE
            + "&ConnectionId=" + connId
            + "&Sec-MS-GEC=" + EdgeTtsDrm.generateSecMsGec()
            + "&Sec-MS-GEC-Version=" + SEC_MS_GEC_VERSION;

        Request request = new Request.Builder()
            .url(url)
            .header("Pragma", "no-cache")
            .header("Cache-Control", "no-cache")
            .header("Origin", "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold")
            .header("User-Agent", USER_AGENT)
            .header("Accept-Language", "en-US,en;q=0.9")
            .header("Cookie", "muid=" + EdgeTtsDrm.generateMuid() + ";")
            .build();

        ByteArrayOutputStream audioOut = new ByteArrayOutputStream();
        CountDownLatch latch = new CountDownLatch(1);
        AtomicReference<Throwable> errorRef = new AtomicReference<>();
        AtomicBoolean completed = new AtomicBoolean(false);

        WebSocket ws = httpClient.newWebSocket(request, new WebSocketListener() {
            @Override
            public void onOpen(WebSocket webSocket, Response response) {
                String timestamp = jsDateString();
                String configMsg = "X-Timestamp:" + timestamp + "\r\n"
                    + "Content-Type:application/json; charset=utf-8\r\n"
                    + "Path:speech.config\r\n\r\n"
                    + "{\"context\":{\"synthesis\":{\"audio\":{\"metadataoptions\":{"
                    + "\"sentenceBoundaryEnabled\":\"true\",\"wordBoundaryEnabled\":\"false\""
                    + "},\"outputFormat\":\"audio-24khz-48kbitrate-mono-mp3\"}}}}\r\n";
                webSocket.send(configMsg);

                String ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'>"
                    + "<voice name='" + escapeXml(voice) + "'>"
                    + "<prosody pitch='" + escapeXml(pitch) + "' rate='" + escapeXml(rate) + "' volume='+0%'>"
                    + escapeXml(cleanControlChars(text))
                    + "</prosody></voice></speak>";

                String ssmlMsg = "X-RequestId:" + UUID.randomUUID().toString().replace("-", "") + "\r\n"
                    + "Content-Type:application/ssml+xml\r\n"
                    + "X-Timestamp:" + timestamp + "Z\r\n"
                    + "Path:ssml\r\n\r\n"
                    + ssml;
                webSocket.send(ssmlMsg);
            }

            @Override
            public void onMessage(WebSocket webSocket, String message) {
                if (message.contains("Path:turn.end")) {
                    completed.set(true);
                    webSocket.close(1000, "done");
                    latch.countDown();
                }
            }

            @Override
            public void onMessage(WebSocket webSocket, ByteString bytes) {
                byte[] raw = bytes.toByteArray();
                if (raw.length < 2) return;
                int headerLen = ((raw[0] & 0xFF) << 8) | (raw[1] & 0xFF);
                if (headerLen + 2 > raw.length) return;
                String headers = new String(raw, 2, headerLen, StandardCharsets.UTF_8);
                if (headers.contains("Path:audio") && headers.contains("Content-Type:audio/mpeg")) {
                    int payloadLen = raw.length - (headerLen + 2);
                    if (payloadLen > 0) {
                        audioOut.write(raw, headerLen + 2, payloadLen);
                    }
                }
            }

            @Override
            public void onFailure(WebSocket webSocket, Throwable t, Response response) {
                if (!completed.get()) {
                    if (response != null && response.code() == 403) {
                        String dateHdr = response.header("Date");
                        errorRef.compareAndSet(null, new ClockSkewRetryException("HTTP 403", dateHdr));
                    } else {
                        errorRef.compareAndSet(null, t);
                    }
                }
                latch.countDown();
            }

            @Override
            public void onClosed(WebSocket webSocket, int code, String reason) {
                latch.countDown();
            }
        });

        boolean finished = latch.await(18, TimeUnit.SECONDS);
        if (!finished) {
            ws.cancel();
            throw new RuntimeException("Edge-TTS 连接超时（18s）");
        }
        if (errorRef.get() != null) {
            Throwable err = errorRef.get();
            if (err instanceof Exception) throw (Exception) err;
            throw new RuntimeException(err);
        }
        byte[] result = audioOut.toByteArray();
        if (result.length == 0) {
            throw new RuntimeException("Edge-TTS 未返回音频数据，请检查声线名称或网络");
        }
        return result;
    }

    private static String jsDateString() {
        SimpleDateFormat fmt = new SimpleDateFormat("EEE MMM dd yyyy HH:mm:ss 'GMT+0000 (Coordinated Universal Time)'", Locale.US);
        fmt.setTimeZone(TimeZone.getTimeZone("GMT"));
        return fmt.format(new Date());
    }

    private static String cleanControlChars(String s) {
        StringBuilder sb = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if ((c <= 8) || (c >= 11 && c <= 12) || (c >= 14 && c <= 31)) {
                sb.append(' ');
            } else {
                sb.append(c);
            }
        }
        return sb.toString();
    }

    private static String escapeXml(String s) {
        return s.replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace("\"", "&quot;")
            .replace("'", "&apos;");
    }

    @Override
    protected void handleOnDestroy() {
        executor.shutdownNow();
        super.handleOnDestroy();
    }

    private static final class ClockSkewRetryException extends Exception {
        final String dateHeader;

        ClockSkewRetryException(String message, String dateHeader) {
            super(message);
            this.dateHeader = dateHeader;
        }
    }
}
