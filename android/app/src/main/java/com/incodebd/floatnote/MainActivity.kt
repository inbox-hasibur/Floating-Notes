package com.incodebd.floatnote

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.util.DisplayMetrics
import android.view.View
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.annotation.Keep
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : AppCompatActivity() {

    private lateinit var mainRoot: LinearLayout
    private lateinit var statusBarSpacer: View
    private lateinit var leftCutoutSpacer: View
    private lateinit var rightCutoutSpacer: View
    private lateinit var navBarSpacer: View
    private lateinit var mainWebView: WebView
    private lateinit var overlayPermBanner: LinearLayout
    private var filePathCallback: ValueCallback<Array<Uri>>? = null

    private var pendingNoteId: String = ""
    private var pendingNoteTitle: String = "Note"
    private var launchOverlayAfterPermission = false

    private var insetsReceived = false
    private var lastInsetsTop = 0
    private var lastInsetsBottom = 0
    private var lastInsetsLeft = 0
    private var lastInsetsRight = 0
    private var isDarkTheme = false
    private var prefsListener: SharedPreferences.OnSharedPreferenceChangeListener? = null

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = filePathCallback
        filePathCallback = null
        if (callback == null) return@registerForActivityResult

        if (result.resultCode == RESULT_OK) {
            val data = result.data
            val clipData = data?.clipData
            val uris = when {
                clipData != null && clipData.itemCount > 0 ->
                    Array(clipData.itemCount) { i -> clipData.getItemAt(i).uri }
                data?.data != null -> arrayOf(data.data!!)
                else -> null
            }
            callback.onReceiveValue(uris)
        } else {
            callback.onReceiveValue(null)
        }
    }

    private val overlaySettingsLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) {
        updatePermissionBanner()
        if (Settings.canDrawOverlays(this)) {
            if (launchOverlayAfterPermission) {
                launchOverlayAfterPermission = false
                startFloatingOverlayWithNotificationCheck(pendingNoteId, pendingNoteTitle)
            } else {
                Toast.makeText(
                    this,
                    "Floating permission enabled! Tap Float on any note.",
                    Toast.LENGTH_SHORT
                ).show()
            }
        }
    }

    private val notificationPermLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) {
        startFloatingOverlayService(pendingNoteId, pendingNoteTitle)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContentView(R.layout.activity_main)

        mainRoot = findViewById(R.id.mainRoot)
        statusBarSpacer = findViewById(R.id.statusBarSpacer)
        leftCutoutSpacer = findViewById(R.id.leftCutoutSpacer)
        rightCutoutSpacer = findViewById(R.id.rightCutoutSpacer)
        navBarSpacer = findViewById(R.id.navBarSpacer)
        mainWebView = findViewById(R.id.mainWebView)
        overlayPermBanner = findViewById(R.id.overlayPermBanner)

        findViewById<TextView>(R.id.btnGrantBanner).setOnClickListener {
            openOverlaySettings()
        }

        val prefs = getSharedPreferences(FloatingOverlayService.PREFS_NAME, MODE_PRIVATE)
        isDarkTheme = prefs.getBoolean(FloatingOverlayService.PREF_IS_DARK, false)
        applyNativeThemeColors(isDarkTheme)

        prefsListener = SharedPreferences.OnSharedPreferenceChangeListener { shared, key ->
            if (key == FloatingOverlayService.PREF_IS_DARK) {
                val nextDark = shared.getBoolean(FloatingOverlayService.PREF_IS_DARK, false)
                runOnUiThread {
                    if (isDarkTheme != nextDark) {
                        isDarkTheme = nextDark
                        applyNativeThemeColors(nextDark)
                        syncThemeToMainWebView(nextDark)
                    }
                }
            }
        }
        prefs.registerOnSharedPreferenceChangeListener(prefsListener)

        ViewCompat.setOnApplyWindowInsetsListener(mainRoot) { _, insets ->
            insetsReceived = true
            val bars = insets.getInsetsIgnoringVisibility(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            lastInsetsLeft = bars.left
            lastInsetsTop = bars.top
            lastInsetsRight = bars.right
            lastInsetsBottom = maxOf(bars.bottom, ime.bottom)
            applySafeAreaSpacers()
            WindowInsetsCompat.CONSUMED
        }
        mainRoot.viewTreeObserver.addOnGlobalLayoutListener {
            applySafeAreaSpacers()
        }
        ViewCompat.requestApplyInsets(mainRoot)
        mainRoot.post { applySafeAreaSpacers() }

        configureWebView()
        mainWebView.loadUrl(getString(R.string.app_url))

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (mainWebView.canGoBack()) {
                    mainWebView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })

        updatePermissionBanner()
        maybePromptOverlayOnFirstLaunch()
    }

    private fun readSystemDimenPx(name: String): Int {
        val resId = resources.getIdentifier(name, "dimen", "android")
        return if (resId > 0) resources.getDimensionPixelSize(resId) else 0
    }

    private fun readScreenBounds(): Pair<Int, Int> {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val bounds = windowManager.currentWindowMetrics.bounds
            bounds.width() to bounds.height()
        } else {
            val dm = DisplayMetrics()
            @Suppress("DEPRECATION")
            windowManager.defaultDisplay.getRealMetrics(dm)
            dm.widthPixels to dm.heightPixels
        }
    }

    private fun applySafeAreaSpacers() {
        val rootLoc = IntArray(2)
        mainRoot.getLocationOnScreen(rootLoc)
        val (screenW, screenH) = readScreenBounds()

        val statusFloor = if (lastInsetsTop > 0) lastInsetsTop else readSystemDimenPx("status_bar_height")
        val targetTop = maxOf(0, statusFloor - rootLoc[1])

        val targetLeft = maxOf(0, lastInsetsLeft - rootLoc[0])
        val rightScreenGap = if (mainRoot.width > 0) maxOf(0, screenW - (rootLoc[0] + mainRoot.width)) else 0
        val targetRight = maxOf(0, lastInsetsRight - rightScreenGap)

        val bottomScreenGap = if (mainRoot.height > 0) maxOf(0, screenH - (rootLoc[1] + mainRoot.height)) else 0
        val fallbackNav = if (!insetsReceived) readSystemDimenPx("navigation_bar_height") else 0
        val bottomFloor = maxOf(lastInsetsBottom, fallbackNav)
        val targetBottom = maxOf(0, bottomFloor - bottomScreenGap)

        updateViewHeightIfChanged(statusBarSpacer, targetTop)
        updateViewHeightIfChanged(navBarSpacer, targetBottom)
        updateViewWidthIfChanged(leftCutoutSpacer, targetLeft)
        updateViewWidthIfChanged(rightCutoutSpacer, targetRight)
    }

    private fun updateViewHeightIfChanged(view: View, targetHeight: Int) {
        val lp = view.layoutParams
        if (lp.height != targetHeight) {
            lp.height = targetHeight
            view.layoutParams = lp
        }
    }

    private fun updateViewWidthIfChanged(view: View, targetWidth: Int) {
        val lp = view.layoutParams
        if (lp.width != targetWidth) {
            lp.width = targetWidth
            view.layoutParams = lp
        }
    }

    private fun applyNativeThemeColors(isDark: Boolean) {
        isDarkTheme = isDark
        val bgHex = if (isDark) "#09090B" else "#FAFAFA"
        val bgColor = Color.parseColor(bgHex)
        window.statusBarColor = bgColor
        window.navigationBarColor = bgColor
        WindowInsetsControllerCompat(window, window.decorView).apply {
            isAppearanceLightStatusBars = !isDark
            isAppearanceLightNavigationBars = !isDark
        }
        mainRoot.setBackgroundColor(bgColor)
        statusBarSpacer.setBackgroundColor(bgColor)
        leftCutoutSpacer.setBackgroundColor(bgColor)
        rightCutoutSpacer.setBackgroundColor(bgColor)
        navBarSpacer.setBackgroundColor(bgColor)
        mainWebView.setBackgroundColor(bgColor)
    }

    private fun syncThemeToMainWebView(isDark: Boolean) {
        val mode = if (isDark) "dark" else "light"
        val script = """
            (function(mode) {
              try { localStorage.setItem('theme', mode); } catch (e) {}
              var root = document.documentElement;
              if (root.classList.contains(mode) && root.style.colorScheme === mode) return;
              root.classList.remove('light', 'dark');
              root.classList.add(mode);
              root.style.colorScheme = mode;
              window.dispatchEvent(new CustomEvent('floatnote-theme-sync', { detail: { theme: mode } }));
            })('$mode');
        """.trimIndent()
        mainWebView.evaluateJavascript(script, null)
    }

    private fun maybePromptOverlayOnFirstLaunch() {
        if (Settings.canDrawOverlays(this)) return
        val prefs = getSharedPreferences("floatnote_prefs", MODE_PRIVATE)
        if (prefs.getBoolean("asked_overlay_once", false)) return
        prefs.edit().putBoolean("asked_overlay_once", true).apply()

        AlertDialog.Builder(this)
            .setTitle(R.string.permission_title)
            .setMessage(R.string.permission_message)
            .setPositiveButton(R.string.permission_grant) { _, _ ->
                launchOverlayAfterPermission = false
                openOverlaySettings()
            }
            .setNegativeButton(R.string.permission_cancel, null)
            .show()
    }

    override fun onResume() {
        super.onResume()
        mainWebView.onResume()
        val latestDark = getSharedPreferences(FloatingOverlayService.PREFS_NAME, MODE_PRIVATE)
            .getBoolean(FloatingOverlayService.PREF_IS_DARK, false)
        if (latestDark != isDarkTheme) {
            isDarkTheme = latestDark
            applyNativeThemeColors(latestDark)
            syncThemeToMainWebView(latestDark)
        }
        updatePermissionBanner()
        mainRoot.post { applySafeAreaSpacers() }
    }

    override fun onDestroy() {
        prefsListener?.let {
            getSharedPreferences(FloatingOverlayService.PREFS_NAME, MODE_PRIVATE)
                .unregisterOnSharedPreferenceChangeListener(it)
        }
        prefsListener = null
        super.onDestroy()
    }

    override fun onPause() {
        CookieManager.getInstance().flush()
        super.onPause()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(mainWebView, true)

        mainWebView.setBackgroundColor(Color.parseColor("#FAFAFA"))
        mainWebView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = true
            cacheMode = WebSettings.LOAD_DEFAULT
            useWideViewPort = true
            loadWithOverviewMode = true
        }

        mainWebView.addJavascriptInterface(FloatNoteBridge(), "AndroidFloatBridge")

        mainWebView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                val host = uri.host ?: return false
                if (host == "floatingnote.vercel.app" || host.endsWith(".floatingnote.vercel.app")) {
                    return false
                }
                startActivity(Intent(Intent.ACTION_VIEW, uri))
                return true
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                CookieManager.getInstance().flush()
            }
        }

        mainWebView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                callback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                filePathCallback?.onReceiveValue(null)
                filePathCallback = callback
                return try {
                    val intent = fileChooserParams?.createIntent()
                        ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "image/*"
                        }
                    fileChooserLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    filePathCallback = null
                    false
                }
            }
        }
    }

    private fun updatePermissionBanner() {
        overlayPermBanner.visibility =
            if (Settings.canDrawOverlays(this)) View.GONE else View.VISIBLE
    }

    private fun openOverlaySettings() {
        val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:$packageName")
        )
        overlaySettingsLauncher.launch(intent)
    }

    private fun promptOverlayPermissionAndLaunch(noteId: String, title: String) {
        pendingNoteId = noteId
        pendingNoteTitle = title
        launchOverlayAfterPermission = true

        AlertDialog.Builder(this)
            .setTitle(R.string.permission_title)
            .setMessage(R.string.permission_message)
            .setPositiveButton(R.string.permission_grant) { _, _ ->
                openOverlaySettings()
            }
            .setNegativeButton(R.string.permission_cancel) { _, _ ->
                launchOverlayAfterPermission = false
            }
            .show()
    }

    private fun startFloatingOverlayWithNotificationCheck(noteId: String, title: String) {
        pendingNoteId = noteId
        pendingNoteTitle = title

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) {
                notificationPermLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                return
            }
        }
        startFloatingOverlayService(noteId, title)
    }

    private fun startFloatingOverlayService(noteId: String, title: String) {
        CookieManager.getInstance().flush()
        val intent = Intent(this, FloatingOverlayService::class.java).apply {
            action = FloatingOverlayService.ACTION_SHOW
            putExtra(FloatingOverlayService.EXTRA_NOTE_ID, noteId)
            putExtra(FloatingOverlayService.EXTRA_NOTE_TITLE, title)
        }
        ContextCompat.startForegroundService(this, intent)
        Toast.makeText(
            this,
            "Floating note active — switch to any app",
            Toast.LENGTH_SHORT
        ).show()
    }

    @Keep
    inner class FloatNoteBridge {
        @JavascriptInterface
        fun openFloatingNote(noteId: String?, title: String?) {
            val safeId = noteId.orEmpty()
            val safeTitle = title?.ifBlank { "Note" } ?: "Note"
            runOnUiThread {
                if (!Settings.canDrawOverlays(this@MainActivity)) {
                    promptOverlayPermissionAndLaunch(safeId, safeTitle)
                } else {
                    startFloatingOverlayWithNotificationCheck(safeId, safeTitle)
                }
            }
        }

        @JavascriptInterface
        fun closeFloatingNote() {
            runOnUiThread {
                stopService(Intent(this@MainActivity, FloatingOverlayService::class.java))
            }
        }

        @JavascriptInterface
        fun hasOverlayPermission(): Boolean {
            return Settings.canDrawOverlays(this@MainActivity)
        }

        @JavascriptInterface
        fun requestOverlayPermission() {
            runOnUiThread {
                openOverlaySettings()
            }
        }

        @JavascriptInterface
        fun setThemeMode(isDark: Boolean) {
            runOnUiThread {
                val prefs = getSharedPreferences(FloatingOverlayService.PREFS_NAME, MODE_PRIVATE)
                if (prefs.getBoolean(FloatingOverlayService.PREF_IS_DARK, false) != isDark) {
                    prefs.edit().putBoolean(FloatingOverlayService.PREF_IS_DARK, isDark).apply()
                }
                applyNativeThemeColors(isDark)
            }
        }
    }
}
