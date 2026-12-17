package com.caiyue.yijing;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * 易经六十四卦 · 离线全典
 * 纯本地 WebView 壳：页面、图片、数据全部内置在 assets/www 中，
 * 不申请 INTERNET 权限，不加载任何外部地址。
 */
public class MainActivity extends Activity {

    private static final String START_URL = "file:///android_asset/www/index.html";
    private static final String PREFS = "yijing_prefs";
    private static final String KEY_THEME = "theme";
    private static final String KEY_URL = "last_url";
    private static final int PAPER_LIGHT = 0xFFF3EDDF;
    private static final int PAPER_DARK = 0xFF161513;

    private WebView web;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        web = new WebView(this);
        web.setBackgroundColor(isDark() ? PAPER_DARK : PAPER_LIGHT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);          // localStorage：收藏 / 笔记 / 浏览记录 / 设置
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        s.setDefaultTextEncodingName("utf-8");
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setGeolocationEnabled(false);
        s.setSaveFormData(false);

        // 只允许停留在内置页面内；任何外部地址一律不加载
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String u = request.getUrl() == null ? "" : request.getUrl().toString();
                if (u.startsWith("file:///android_asset/www/")) return false;
                if (u.startsWith("file:///android_asset/www/index.html")) return false;
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "YJNative");

        setContentView(web);
        applyBars(isDark());

        if (savedInstanceState == null) {
            web.loadUrl(START_URL);
        } else {
            String last = getSharedPreferences(PREFS, MODE_PRIVATE).getString(KEY_URL, START_URL);
            web.loadUrl(last == null ? START_URL : last);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (web != null && web.getUrl() != null && web.getUrl().startsWith("file:///android_asset/www/")) {
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString(KEY_URL, web.getUrl()).apply();
        }
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        applyBars(isDark());
    }

    private boolean isDark() {
        return "dark".equals(getSharedPreferences(PREFS, MODE_PRIVATE).getString(KEY_THEME, "light"));
    }

    /** 页面主题变化时由 JS 调用，让状态栏 / 导航栏底色与图标明暗跟随页面主题 */
    public final class Bridge {
        @JavascriptInterface
        public void onTheme(final String theme) {
            final boolean dark = "dark".equals(theme);
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString(KEY_THEME, dark ? "dark" : "light").apply();
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    applyBars(dark);
                }
            });
        }

        /** 页面内左上角返回按钮：与系统返回键走同一套逻辑 */
        @JavascriptInterface
        public void back() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    onBackPressed();
                }
            });
        }
    }

    @SuppressWarnings("deprecation")
    private void applyBars(boolean dark) {
        int bg = dark ? PAPER_DARK : PAPER_LIGHT;
        Window w = getWindow();
        w.setStatusBarColor(bg);
        w.setNavigationBarColor(bg);
        if (web != null) web.setBackgroundColor(bg);
        View decor = w.getDecorView();
        int flags = decor.getSystemUiVisibility();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (dark) {
                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            } else {
                flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            }
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            if (dark) flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            else flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        }
        decor.setSystemUiVisibility(flags);
    }

    @Override
    public void onBackPressed() {
        if (web == null) {
            super.onBackPressed();
            return;
        }
        String url = web.getUrl();
        // 在卦象详情（任意板块）按返回：直接回到软件主页，并清空历史，避免再返回时又跳回卦页
        if (url != null && url.contains("#/hex/")) {
            web.evaluateJavascript(
                    "(function(){try{if(window.YJGoHome){window.YJGoHome();return;}}catch(e){}" +
                    "location.replace(location.pathname + location.search + '#/home');})()",
                    new ValueCallback<String>() {
                        @Override
                        public void onReceiveValue(String value) {
                            if (web != null) {
                                web.postDelayed(new Runnable() {
                                    @Override
                                    public void run() {
                                        if (web != null) web.clearHistory();
                                    }
                                }, 160);
                            }
                        }
                    });
            return;
        }
        if (web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.removeJavascriptInterface("YJNative");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
