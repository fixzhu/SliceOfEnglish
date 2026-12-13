package com.sliceofenglish.app;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

/**
 * Java port of edge_tts 7.3.1 DRM (Sec-MS-GEC v2) with clock skew handling.
 */
public final class EdgeTtsDrm {
    private static final long WIN_EPOCH = 11644473600L;
    private static final double S_TO_NS = 1e9;
    private static final String TRUSTED_CLIENT_TOKEN = "6A5AA1D4EAFF4E9FB37E23D68491D6F4";
    private static final long U32_MASK = 0xFFFFFFFFL;
    private static final SecureRandom RANDOM = new SecureRandom();

    private static volatile double clockSkewSeconds = 0.0;

    private static final long[] SHA256_INITIAL = {
        0x6A09E667L, 0xBB67AE85L, 0x3C6EF372L, 0xA54FF53AL,
        0x510E527FL, 0x9B05688CL, 0x1F83D9ABL, 0x5BE0CD19L,
    };

    private static final long[] SHA256_STATE = {
        0xFD9FBEA2L, 0x91243CE7L, 0xBE499094L, 0xCD2E1E0AL,
        0x6C006F49L, 0x04BD35ABL, 0xFEB0A7E4L, 0x03EFFBD2L,
    };

    private static final long[] SHA256_SCHEDULE = {
        0xEB24BF9EL, 0x1558691FL, 0xA0C09EE2L, 0x0CFA32BAL,
        0xA622EE8CL, 0xD1DD9491L, 0xC0DD25A0L, 0xF9E70AB6L,
        0xF0C31573L, 0x7058CE4EL, 0x7188E606L, 0x00E5AB33L,
        0xD258B060L, 0x72766564L,
    };

    private static final long[] SHA256_ROUND_CONSTANTS = {
        0x428A2F98L, 0x71374491L, 0xB5C0FBCFL, 0xE9B5DBA5L,
        0x3956C25BL, 0x59F111F1L, 0x923F82A4L, 0xAB1C5ED5L,
        0xD807AA98L, 0x12835B01L, 0x243185BEL, 0x550C7DC3L,
        0x72BE5D74L, 0x80DEB1FEL, 0x9BDC06A7L, 0xC19BF174L,
        0xE49B69C1L, 0xEFBE4786L, 0x0FC19DC6L, 0x240CA1CCL,
        0x2DE92C6FL, 0x4A7484AAL, 0x5CB0A9DCL, 0x76F988DAL,
        0x983E5152L, 0xA831C66DL, 0xB00327C8L, 0xBF597FC7L,
        0xC6E00BF3L, 0xD5A79147L, 0x06CA6351L, 0x14292967L,
        0x27B70A85L, 0x2E1B2138L, 0x4D2C6DFCL, 0x53380D13L,
        0x650A7354L, 0x766A0ABBL, 0x81C2C92EL, 0x92722C85L,
        0xA2BFE8A1L, 0xA81A664BL, 0xC24B8B70L, 0xC76C51A3L,
        0xD192E819L, 0xD6990624L, 0xF40E3585L, 0x106AA070L,
        0x19A4C116L, 0x1E376C08L, 0x2748774CL, 0x34B0BCB5L,
        0x391C0CB3L, 0x4ED8AA4AL, 0x5B9CCA4FL, 0x682E6FF3L,
        0x748F82EEL, 0x78A5636FL, 0x84C87814L, 0x8CC70208L,
        0x90BEFFFAL, 0xA4506CEBL, 0xBEF9A3F7L, 0xC67178F2L,
    };

    private static final long SHA256_ADJUSTMENT = 0xC9DC06A7L;
    private static final long[] SHA256_BLOCK_CONSTANTS = buildBlockConstants();

    private static final long SHA256_SIGMA0_ADJUSTMENT = 0x059C0B80L;
    private static final long SHA256_SIGMA1_ADJUSTMENT = 0x000B92C0L;

    private static final long[][] CS64_COEFFICIENTS = {
        {0xE82E91B1L, 0xB32700D0L},
        {0x44DE24C6L, 0x88DFF51DL},
        {0x3BEB65BCL, 0x29514038L},
        {0xC89C5933L, 0xB328CBDFL},
        {0x8D1EC211L, 0xD405B4D5L},
        {0x314EF5D5L, 0x26E55F3CL},
        {0xE92491B1L, 0x607801C6L},
        {0xF0A5B9D5L, 0x82B2C1FBL},
        {0x06064CF3L, 0xFA51A3DAL},
        {0xDA79FA60L, 0x207CC464L},
        {0xBED20560L, 0x3C3C74F3L},
        {0x89F9C9F8L, 0xD2D14B61L},
        {0x35FA38C6L, 0xBB04A2C1L},
        {0xCB49E3C6L, 0xC5626167L},
    };
    private static final long CS64_FACTOR = 0x82893933L;
    private static final long CS64_ADJUSTMENT0 = 0xF2F90B1AL;
    private static final long CS64_ADJUSTMENT1 = 0x0B1A0000L;

    private EdgeTtsDrm() {}

    private static long[] buildBlockConstants() {
        long[] copy = SHA256_ROUND_CONSTANTS.clone();
        copy[14] = SHA256_ADJUSTMENT;
        return copy;
    }

    private static long rotr32(long v, int bits) {
        long x = v & U32_MASK;
        return ((x >>> bits) | (x << (32 - bits))) & U32_MASK;
    }

    private static long rol16(long v) {
        long x = v & U32_MASK;
        return ((x << 16) | (x >>> 16)) & U32_MASK;
    }

    private static long sigma0(long v) {
        long x = v & U32_MASK;
        return (rotr32(x, 7) ^ rotr32(x, 18) ^ (x >>> 3)) & U32_MASK;
    }

    private static long sigma1(long v) {
        long x = v & U32_MASK;
        return (rotr32(x, 17) ^ rotr32(x, 19) ^ (x >>> 10)) & U32_MASK;
    }

    private static List<Long> wordsLe4Even(byte[] data) {
        int rem = data.length % 4;
        int padLen = rem == 0 ? 0 : 4 - rem;
        byte[] padded = new byte[data.length + padLen];
        System.arraycopy(data, 0, padded, 0, data.length);
        List<Long> words = new ArrayList<>();
        ByteBuffer bb = ByteBuffer.wrap(padded).order(ByteOrder.LITTLE_ENDIAN);
        while (bb.hasRemaining()) {
            words.add(bb.getInt() & U32_MASK);
        }
        if (words.size() % 2 != 0) {
            words.add(0L);
        }
        return words;
    }

    private static long[] sha256Rounds(long[] state, List<Long> words, int firstRound) {
        long a = state[0], b = state[1], c = state[2], d = state[3];
        long e = state[4], f = state[5], g = state[6], h = state[7];
        long[] constants = firstRound == 14 ? SHA256_BLOCK_CONSTANTS : SHA256_ROUND_CONSTANTS;
        for (int idx = firstRound; idx < 64; idx++) {
            long s1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25);
            long ch = g ^ (e & (f ^ g));
            long t1 = (h + s1 + ch + constants[idx] + words.get(idx)) & U32_MASK;
            long s0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22);
            long maj = (a & b) | (c & (a | b));
            long t2 = (s0 + maj) & U32_MASK;
            h = g;
            g = f;
            f = e;
            e = (d + t1) & U32_MASK;
            d = c;
            c = b;
            b = a;
            a = (t1 + t2) & U32_MASK;
        }
        return new long[]{a, b, c, d, e, f, g, h};
    }

    private static void expandSha256Schedule(List<Long> words, int firstWord) {
        for (int idx = firstWord; idx < 64; idx++) {
            long x = words.get(idx - 2);
            long y = words.get(idx - 15);
            long val = (sigma1(x) + words.get(idx - 7) + sigma0(y) + words.get(idx - 16)) & U32_MASK;
            words.add(val);
        }
    }

    private static long bytes3BigEndian(byte[] data, int offset) {
        return ((data[offset] & 0xFFL) << 16)
            | ((data[offset + 1] & 0xFFL) << 8)
            | (data[offset + 2] & 0xFFL);
    }

    private static long bytes4BigEndian(byte[] data, int offset) {
        return ((data[offset] & 0xFFL) << 24)
            | ((data[offset + 1] & 0xFFL) << 16)
            | ((data[offset + 2] & 0xFFL) << 8)
            | (data[offset + 3] & 0xFFL);
    }

    private static long[] sha256Init(byte[] first7) {
        List<Long> words = new ArrayList<>(64);
        for (int i = 0; i < 14; i++) {
            words.add(0L);
        }
        words.add(bytes3BigEndian(first7, 0));
        words.add(bytes4BigEndian(first7, 3));

        for (int idx = 16; idx < 30; idx++) {
            long value = SHA256_SCHEDULE[idx - 16];
            if (idx - 2 >= 14) {
                long s1 = sigma1(words.get(idx - 2));
                if (idx == 16) {
                    s1 ^= SHA256_SIGMA1_ADJUSTMENT;
                }
                value += s1;
            }
            if (idx - 7 >= 14) {
                value += words.get(idx - 7);
            }
            if (idx - 15 >= 14) {
                long s0 = sigma0(words.get(idx - 15));
                if (idx == 29) {
                    s0 ^= SHA256_SIGMA0_ADJUSTMENT;
                }
                value += s0;
            }
            words.add(value & U32_MASK);
        }

        long w30 = (sigma1(words.get(28))
            + words.get(23)
            + sigma0(words.get(15))
            + words.get(14)
            + SHA256_ADJUSTMENT
            - SHA256_ROUND_CONSTANTS[14]) & U32_MASK;
        words.add(w30);

        expandSha256Schedule(words, 31);
        long[] working = sha256Rounds(SHA256_STATE, words, 14);
        long[] result = new long[8];
        for (int i = 0; i < 8; i++) {
            result[i] = (SHA256_INITIAL[i] + working[i]) & U32_MASK;
        }
        return result;
    }

    private static byte[] sha256Digest(byte[] data) {
        int length = 57 + data.length;
        int remLen = data.length - 7;
        int zeroPad = Math.floorMod(55 - length, 64);
        byte[] padded = new byte[remLen + 1 + zeroPad + 8];
        System.arraycopy(data, 7, padded, 0, remLen);
        padded[remLen] = (byte) 0x80;
        long bitLen = (long) length * 8L;
        ByteBuffer.wrap(padded, padded.length - 8, 8)
            .order(ByteOrder.BIG_ENDIAN)
            .putLong(bitLen);

        byte[] first7 = new byte[7];
        System.arraycopy(data, 0, first7, 0, 7);
        long[] state = sha256Init(first7);

        for (int offset = 0; offset < padded.length; offset += 64) {
            List<Long> words = new ArrayList<>(64);
            for (int i = 0; i < 16; i++) {
                words.add(bytes4BigEndian(padded, offset + i * 4));
            }
            expandSha256Schedule(words, 16);
            long[] working = sha256Rounds(state, words, 0);
            for (int i = 0; i < 8; i++) {
                state[i] = (state[i] + working[i]) & U32_MASK;
            }
        }

        ByteBuffer out = ByteBuffer.allocate(32).order(ByteOrder.BIG_ENDIAN);
        for (long w : state) {
            out.putInt((int) (w & U32_MASK));
        }
        return out.array();
    }

    private static long[] cs64Digest(byte[] data, byte[] digest) {
        ByteBuffer bb = ByteBuffer.wrap(digest).order(ByteOrder.LITTLE_ENDIAN);
        long keyA = (bb.getInt() & U32_MASK) | 1L;
        long keyB = (bb.getInt() & U32_MASK) | 1L;

        long factor0 = (keyA * CS64_FACTOR) & U32_MASK;
        long factor1 = (keyB * CS64_FACTOR) & U32_MASK;

        List<Long> terms = new ArrayList<>();
        List<Long> offsets = new ArrayList<>();
        for (int i = 0; i < CS64_COEFFICIENTS.length; i++) {
            long coeff = CS64_COEFFICIENTS[i][0];
            long off = CS64_COEFFICIENTS[i][1];
            terms.add((coeff * (i % 2 == 0 ? factor0 : factor1)) & U32_MASK);
            offsets.add(off);
        }

        byte[] prefixed = new byte[data.length + 1];
        prefixed[0] = 0;
        System.arraycopy(data, 0, prefixed, 1, data.length);
        List<Long> dataWords = wordsLe4Even(prefixed);

        for (int i = 0; i < dataWords.size(); i++) {
            long word = dataWords.get(i);
            long term = (word * (i % 2 == 0 ? keyA : keyB)) & U32_MASK;
            long off = (rol16(word) * (i % 2 == 0 ? 0xEF0569FBL : 0xC31713DBL)) & U32_MASK;
            if (i == 0) {
                term = (term + ((CS64_ADJUSTMENT0 * factor0) & U32_MASK)) & U32_MASK;
                off = (off + CS64_ADJUSTMENT1) & U32_MASK;
            }
            terms.add(term);
            offsets.add(off);
        }

        long swapAcc = 0, swapLast = 0, state = 0, acc = 0;
        for (int i = 0; i < terms.size(); i += 2) {
            long x = terms.get(i);
            long y = terms.get(i + 1);

            long t = rol16((offsets.get(i) + x) & U32_MASK);
            long q = (t * 0x76F50F34L) & U32_MASK;
            swapAcc = (swapAcc + ((rol16(q) * 0xC3EFEA97L + q) & U32_MASK)) & U32_MASK;

            t = rol16((offsets.get(i + 1) + y) & U32_MASK);
            q = (t * 0x1881CE3CL) & U32_MASK;
            swapLast = (rol16(q) * 0x35BD1EC9L + q) & U32_MASK;
            swapAcc = (swapAcc + swapLast) & U32_MASK;

            state = (state * keyA + x) & U32_MASK;
            state = (rol16(state) * 0xCF98B111L) & U32_MASK;
            state = (rol16(state) * 0x87085B9FL) & U32_MASK;
            state = (rol16(state) * 0x12CEB96DL) & U32_MASK;
            state = (rol16(state) * 0x257E1D83L) & U32_MASK;
            acc = (acc + state) & U32_MASK;

            t = (state * keyB + y) & U32_MASK;
            t = (rol16(t) * 0xA27416F5L) & U32_MASK;
            t = (rol16(t) * 0xD38396FFL) & U32_MASK;
            state = (rol16((rol16(t) * 0x7C932B89L) & U32_MASK) * 0xBFA49F69L) & U32_MASK;
            acc = (acc + state) & U32_MASK;
        }
        return new long[]{(swapLast ^ state) & U32_MASK, (swapAcc ^ acc) & U32_MASK};
    }

    private static String toHexUpper(byte[] bytes) {
        char[] hexArray = "0123456789ABCDEF".toCharArray();
        char[] hexChars = new char[bytes.length * 2];
        for (int i = 0; i < bytes.length; i++) {
            int v = bytes[i] & 0xFF;
            hexChars[i * 2] = hexArray[v >>> 4];
            hexChars[i * 2 + 1] = hexArray[v & 0x0F];
        }
        return new String(hexChars);
    }

    public static String generateSecMsGecV2(Double unixTimestampOverride) {
        double ticks = unixTimestampOverride != null
            ? unixTimestampOverride
            : (System.currentTimeMillis() / 1000.0) + clockSkewSeconds;
        ticks += WIN_EPOCH;
        ticks -= ticks % 300.0;
        ticks *= S_TO_NS / 100.0;

        String rawStr = String.format(Locale.US, "%.0f%s", ticks, TRUSTED_CLIENT_TOKEN);
        byte[] data = rawStr.getBytes(StandardCharsets.US_ASCII);
        byte[] digest = sha256Digest(data);
        long[] cs = cs64Digest(data, digest);

        byte[] csBytes = ByteBuffer.allocate(8)
            .order(ByteOrder.LITTLE_ENDIAN)
            .putInt((int) (cs[0] & U32_MASK))
            .putInt((int) (cs[1] & U32_MASK))
            .array();
        return toHexUpper(csBytes) + "-" + toHexUpper(digest);
    }

    public static String generateSecMsGec() {
        return generateSecMsGecV2(null);
    }

    public static String generateMuid() {
        byte[] bytes = new byte[16];
        RANDOM.nextBytes(bytes);
        return toHexUpper(bytes);
    }

    public static boolean adjustClockSkewFromDateHeader(String dateHeader) {
        if (dateHeader == null || dateHeader.trim().isEmpty()) {
            return false;
        }
        String[] patterns = {
            "EEE, dd MMM yyyy HH:mm:ss zzz",
            "EEEE, dd-MMM-yy HH:mm:ss zzz",
            "EEE MMM d HH:mm:ss yyyy"
        };
        for (String pattern : patterns) {
            try {
                SimpleDateFormat fmt = new SimpleDateFormat(pattern, Locale.US);
                fmt.setTimeZone(TimeZone.getTimeZone("GMT"));
                Date parsed = fmt.parse(dateHeader.trim());
                if (parsed != null) {
                    double serverSec = parsed.getTime() / 1000.0;
                    double clientSec = (System.currentTimeMillis() / 1000.0) + clockSkewSeconds;
                    clockSkewSeconds += (serverSec - clientSec);
                    return true;
                }
            } catch (Exception ignored) {
                // try next RFC date format
            }
        }
        return false;
    }

    public static void main(String[] args) {
        double ts = args.length > 0 ? Double.parseDouble(args[0]) : 1700000000.0;
        System.out.println(generateSecMsGecV2(ts));
    }
}
