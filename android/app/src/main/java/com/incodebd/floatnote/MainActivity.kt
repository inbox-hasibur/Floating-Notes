package com.incodebd.floatnote

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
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
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : AppCompatActivity() {

    private lateinit var mainWebView: WebView
    private lateinit var overlayPermBanner: LinearLayout
    private var filePathCallback: ValueCallback<Array<Uri>>? = null

    private var pendingNoteId: String = ""
    private var pendingNoteTitle: String = "Note"
    private var launchOverlayAfterPermission = false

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
        setContentView(R.layout.activity_main)

        window.statusBarColor = Color.parseColor("#FAFAFA")
        window.navigationBarColor = Color.parseColor("#FAFAFA")
        WindowInsetsControllerCompat(window, window.decorView).apply {
            isAppearanceLightStatusBars = true
            isAppearanceLightNavigationBars = true
        }

        val mainRoot = findViewById<View>(R.id.mainRoot)
        mainWebView = findViewById(R.id.mainWebView)
        overlayPermBanner = findViewById(R.id.overlayPermBanner)
        findViewById<TextView>(R.id.btnGrantBanner).setOnClickListener {
            openOverlaySettings()
        }

        ViewCompat.setOnApplyWindowInsetsListener(mainRoot) { view, insets ->
            val safeInsets = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or
                    WindowInsetsCompat.Type.displayCutout() or
                    WindowInsetsCompat.Type.ime()
            )
            view.setPadding(safeInsets.left, safeInsets.top, safeInsets.right, safeInsets.bottom)
            WindowInsetsCompat.CONSUMED
        }
        ViewCompat.requestApplyInsets(mainRoot)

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
        updatePermissionBanner()
        maybePromptOverlayOnFirstLaunch()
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
    }
}
