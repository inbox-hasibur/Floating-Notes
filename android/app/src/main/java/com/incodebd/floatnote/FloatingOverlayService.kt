package com.incodebd.floatnote

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.graphics.Outline
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.view.Gravity
import android.view.LayoutInflater
import android.view.MotionEvent
import android.view.View
import android.view.ViewOutlineProvider
import android.view.WindowManager
import android.view.inputmethod.InputMethodManager
import android.webkit.CookieManager
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.app.NotificationCompat
import kotlin.math.abs

class FloatingOverlayService : Service() {

    companion object {
        const val ACTION_SHOW = "com.incodebd.floatnote.ACTION_SHOW"
        const val ACTION_COLLAPSE = "com.incodebd.floatnote.ACTION_COLLAPSE"
        const val ACTION_CLOSE = "com.incodebd.floatnote.ACTION_CLOSE"
        const val EXTRA_NOTE_ID = "extra_note_id"
        const val EXTRA_NOTE_TITLE = "extra_note_title"

        const val PREFS_NAME = "floatnote_prefs"
        const val PREF_IS_DARK = "is_dark"

        private const val CHANNEL_ID = "floatnote_overlay"
        private const val NOTIF_ID = 4107
    }

    private lateinit var windowManager: WindowManager
    private lateinit var imm: InputMethodManager
    private lateinit var prefs: SharedPreferences
    private lateinit var overlayRoot: View
    private lateinit var capsulePill: LinearLayout
    private lateinit var capsuleIcon: ImageView
    private lateinit var capsuleTitle: TextView
    private lateinit var expandedCard: FrameLayout
    private lateinit var cardInner: LinearLayout
    private lateinit var dragBar: LinearLayout
    private lateinit var dragBarIcon: ImageView
    private lateinit var dragDivider: View
    private lateinit var overlayBarTitle: TextView
    private lateinit var btnThemeToggle: ImageView
    private lateinit var btnModeToggle: TextView
    private lateinit var btnCollapse: TextView
    private lateinit var btnCloseOverlay: TextView
    private lateinit var resizeHandle: TextView
    private lateinit var overlayWebView: WebView
    private lateinit var layoutParams: WindowManager.LayoutParams

    private val mainHandler = Handler(Looper.getMainLooper())
    private var prefsListener: SharedPreferences.OnSharedPreferenceChangeListener? = null

    private var currentNoteId: String = ""
    private var currentNoteTitle: String = "Note"
    private var isCollapsed = false
    private var isFocusableMode = true
    private var isDarkTheme = false
    private var savedCardWidth = 0
    private var savedCardHeight = 0

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        imm = getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager
        prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
        isDarkTheme = prefs.getBoolean(PREF_IS_DARK, false)

        overlayRoot = LayoutInflater.from(this).inflate(R.layout.layout_floating_overlay, null)
        capsulePill = overlayRoot.findViewById(R.id.capsulePill)
        capsuleIcon = overlayRoot.findViewById(R.id.capsuleIcon)
        capsuleTitle = overlayRoot.findViewById(R.id.capsuleTitle)
        expandedCard = overlayRoot.findViewById(R.id.expandedCard)
        cardInner = overlayRoot.findViewById(R.id.cardInner)
        dragBar = overlayRoot.findViewById(R.id.dragBar)
        dragBarIcon = overlayRoot.findViewById(R.id.dragBarIcon)
        dragDivider = overlayRoot.findViewById(R.id.dragDivider)
        overlayBarTitle = overlayRoot.findViewById(R.id.overlayBarTitle)
        btnThemeToggle = overlayRoot.findViewById(R.id.btnThemeToggle)
        btnModeToggle = overlayRoot.findViewById(R.id.btnModeToggle)
        btnCollapse = overlayRoot.findViewById(R.id.btnCollapse)
        btnCloseOverlay = overlayRoot.findViewById(R.id.btnCloseOverlay)
        resizeHandle = overlayRoot.findViewById(R.id.resizeHandle)
        overlayWebView = overlayRoot.findViewById(R.id.overlayWebView)

        configureCleanRoundedEdges()
        applyOverlayTheme(isDarkTheme)

        prefsListener = SharedPreferences.OnSharedPreferenceChangeListener { shared, key ->
            if (key == PREF_IS_DARK) {
                val nextDark = shared.getBoolean(PREF_IS_DARK, false)
                mainHandler.post {
                    if (isDarkTheme != nextDark) {
                        isDarkTheme = nextDark
                        applyOverlayTheme(nextDark)
                    }
                    syncThemeToWebView(nextDark)
                }
            }
        }
        prefs.registerOnSharedPreferenceChangeListener(prefsListener)

        val metrics = resources.displayMetrics
        savedCardWidth = minOf(dpToPx(320), metrics.widthPixels - dpToPx(24))
        savedCardHeight = minOf(dpToPx(300), (metrics.heightPixels * 0.48f).toInt())

        val minTopY = readStatusBarFloorPx()

        layoutParams = WindowManager.LayoutParams(
            savedCardWidth,
            savedCardHeight,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = dpToPx(16)
            y = maxOf(dpToPx(96), minTopY + dpToPx(16))
            softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
        }

        configureWebView()
        setupControls()
        windowManager.addView(overlayRoot, layoutParams)
    }

    private fun configureCleanRoundedEdges() {
        // Remove all native drop shadows so transparent WindowManager corners stay artifact-free
        overlayRoot.elevation = 0f
        capsulePill.elevation = 0f
        capsulePill.stateListAnimator = null
        expandedCard.elevation = 0f
        expandedCard.stateListAnimator = null

        val outerRadiusPx = dpToPx(10).toFloat()
        val innerRadiusPx = dpToPx(9).toFloat()
        val innerRadiusInt = dpToPx(9)

        expandedCard.outlineProvider = object : ViewOutlineProvider() {
            override fun getOutline(view: View, outline: Outline) {
                outline.setRoundRect(0, 0, view.width, view.height, outerRadiusPx)
            }
        }
        expandedCard.clipToOutline = true

        cardInner.outlineProvider = object : ViewOutlineProvider() {
            override fun getOutline(view: View, outline: Outline) {
                outline.setRoundRect(0, 0, view.width, view.height, innerRadiusPx)
            }
        }
        cardInner.clipToOutline = true

        // Clip only the bottom corners of the WebView cleanly inside cardInner
        overlayWebView.outlineProvider = object : ViewOutlineProvider() {
            override fun getOutline(view: View, outline: Outline) {
                outline.setRoundRect(0, -innerRadiusInt, view.width, view.height, innerRadiusPx)
            }
        }
        overlayWebView.clipToOutline = true
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_CLOSE) {
            stopSelf()
            return START_NOT_STICKY
        }

        val notification = buildNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(NOTIF_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else {
            startForeground(NOTIF_ID, notification)
        }

        val latestDark = prefs.getBoolean(PREF_IS_DARK, false)
        if (isDarkTheme != latestDark) {
            isDarkTheme = latestDark
            applyOverlayTheme(latestDark)
        }

        if (intent?.action == ACTION_COLLAPSE) {
            setCollapsed(!isCollapsed)
            return START_STICKY
        }

        val incomingId = intent?.getStringExtra(EXTRA_NOTE_ID) ?: ""
        val incomingTitle = intent?.getStringExtra(EXTRA_NOTE_TITLE)?.ifBlank { "Note" } ?: currentNoteTitle
        currentNoteTitle = incomingTitle
        capsuleTitle.text = incomingTitle
        overlayBarTitle.text = incomingTitle

        if (isCollapsed) {
            setCollapsed(false)
        }

        if (incomingId != currentNoteId || overlayWebView.url.isNullOrBlank()) {
            currentNoteId = incomingId
            val targetUrl = buildString {
                append(getString(R.string.overlay_url_base))
                append("?android=1")
                if (incomingId.isNotBlank()) {
                    append("&noteId=")
                    append(Uri.encode(incomingId))
                }
            }
            overlayWebView.loadUrl(targetUrl)
        } else {
            overlayWebView.evaluateJavascript("window.dispatchEvent(new Event('storage'));", null)
            syncThemeToWebView(isDarkTheme)
        }
        setOverlayFocusable(true)
        return START_STICKY
    }

    @SuppressLint("SetJavaScriptEnabled", "ClickableViewAccessibility")
    private fun configureWebView() {
        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(overlayWebView, true)

        overlayWebView.setBackgroundColor(Color.parseColor(if (isDarkTheme) "#16161A" else "#FFFFFF"))
        overlayWebView.isFocusable = true
        overlayWebView.isFocusableInTouchMode = true
        overlayWebView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = true
            cacheMode = WebSettings.LOAD_DEFAULT
            useWideViewPort = true
            loadWithOverviewMode = true
        }

        overlayWebView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                val host = uri.host ?: return false
                if (host == "floatingnote.vercel.app" || host.endsWith(".floatingnote.vercel.app")) {
                    return false
                }
                startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                return true
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                CookieManager.getInstance().flush()
                syncThemeToWebView(isDarkTheme)
            }
        }

        overlayWebView.setOnTouchListener { _, event ->
            if (event.action == MotionEvent.ACTION_DOWN && !isCollapsed) {
                setOverlayFocusable(true)
            }
            false
        }
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun setupControls() {
        overlayRoot.setOnTouchListener { _, event ->
            if (event.action == MotionEvent.ACTION_OUTSIDE && !isCollapsed && isFocusableMode) {
                setOverlayFocusable(false)
            }
            false
        }

        btnThemeToggle.setOnClickListener {
            val nextDark = !isDarkTheme
            isDarkTheme = nextDark
            prefs.edit().putBoolean(PREF_IS_DARK, nextDark).apply()
            applyOverlayTheme(nextDark)
            syncThemeToWebView(nextDark)
        }

        btnModeToggle.setOnClickListener {
            setOverlayFocusable(!isFocusableMode)
        }

        btnCollapse.setOnClickListener {
            setCollapsed(true)
        }

        btnCloseOverlay.setOnClickListener {
            stopSelf()
        }

        dragBar.setOnTouchListener(object : View.OnTouchListener {
            private var startX = 0
            private var startY = 0
            private var touchX = 0f
            private var touchY = 0f

            override fun onTouch(v: View, event: MotionEvent): Boolean {
                when (event.actionMasked) {
                    MotionEvent.ACTION_DOWN -> {
                        startX = layoutParams.x
                        startY = layoutParams.y
                        touchX = event.rawX
                        touchY = event.rawY
                        return true
                    }
                    MotionEvent.ACTION_MOVE -> {
                        val metrics = resources.displayMetrics
                        val dx = (event.rawX - touchX).toInt()
                        val dy = (event.rawY - touchY).toInt()
                        val minTop = readStatusBarFloorPx()
                        layoutParams.x = (startX + dx).coerceIn(0, maxOf(0, metrics.widthPixels - dpToPx(80)))
                        layoutParams.y = (startY + dy).coerceIn(minTop, maxOf(minTop, metrics.heightPixels - dpToPx(80)))
                        updateOverlayLayoutSafe()
                        return true
                    }
                }
                return false
            }
        })

        capsulePill.setOnTouchListener(object : View.OnTouchListener {
            private var startX = 0
            private var startY = 0
            private var touchX = 0f
            private var touchY = 0f
            private var moved = false

            override fun onTouch(v: View, event: MotionEvent): Boolean {
                when (event.actionMasked) {
                    MotionEvent.ACTION_DOWN -> {
                        startX = layoutParams.x
                        startY = layoutParams.y
                        touchX = event.rawX
                        touchY = event.rawY
                        moved = false
                        return true
                    }
                    MotionEvent.ACTION_MOVE -> {
                        val dx = (event.rawX - touchX).toInt()
                        val dy = (event.rawY - touchY).toInt()
                        if (abs(dx) > 10 || abs(dy) > 10) moved = true
                        val metrics = resources.displayMetrics
                        val minTop = readStatusBarFloorPx()
                        layoutParams.x = (startX + dx).coerceIn(0, maxOf(0, metrics.widthPixels - dpToPx(80)))
                        layoutParams.y = (startY + dy).coerceIn(minTop, maxOf(minTop, metrics.heightPixels - dpToPx(50)))
                        updateOverlayLayoutSafe()
                        return true
                    }
                    MotionEvent.ACTION_UP -> {
                        if (!moved) {
                            setCollapsed(false)
                            setOverlayFocusable(true)
                        }
                        return true
                    }
                }
                return false
            }
        })

        resizeHandle.setOnTouchListener(object : View.OnTouchListener {
            private var startW = 0
            private var startH = 0
            private var touchX = 0f
            private var touchY = 0f

            override fun onTouch(v: View, event: MotionEvent): Boolean {
                when (event.actionMasked) {
                    MotionEvent.ACTION_DOWN -> {
                        startW = layoutParams.width
                        startH = layoutParams.height
                        touchX = event.rawX
                        touchY = event.rawY
                        return true
                    }
                    MotionEvent.ACTION_MOVE -> {
                        val metrics = resources.displayMetrics
                        val dx = (event.rawX - touchX).toInt()
                        val dy = (event.rawY - touchY).toInt()
                        val nextW = (startW + dx).coerceIn(dpToPx(220), metrics.widthPixels - dpToPx(12))
                        val nextH = (startH + dy).coerceIn(dpToPx(180), metrics.heightPixels - dpToPx(64))
                        savedCardWidth = nextW
                        savedCardHeight = nextH
                        layoutParams.width = nextW
                        layoutParams.height = nextH
                        updateOverlayLayoutSafe()
                        return true
                    }
                }
                return false
            }
        })
    }

    private fun applyOverlayTheme(isDark: Boolean) {
        val cardBgHex = if (isDark) "#16161A" else "#FFFFFF"
        val barBgHex = if (isDark) "#0E0E11" else "#F4F4F5"
        val borderHex = if (isDark) "#34343C" else "#D4D4D8"
        val dividerHex = if (isDark) "#242429" else "#E4E4E7"
        val textHex = if (isDark) "#FAFAFA" else "#09090B"
        val mutedHex = if (isDark) "#A1A1AA" else "#52525B"
        val pillBgHex = if (isDark) "#F516161A" else "#F5FFFFFF"

        expandedCard.background = GradientDrawable().apply {
            shape = GradientDrawable.RECTANGLE
            cornerRadius = dpToPx(10).toFloat()
            setColor(Color.parseColor(cardBgHex))
            setStroke(dpToPx(1), Color.parseColor(borderHex))
        }

        capsulePill.background = GradientDrawable().apply {
            shape = GradientDrawable.RECTANGLE
            cornerRadius = dpToPx(999).toFloat()
            setColor(Color.parseColor(pillBgHex))
            setStroke(dpToPx(1), Color.parseColor(borderHex))
        }

        val iconRes = if (isDark) R.drawable.ic_float_note_dark else R.drawable.ic_float_note
        capsuleIcon.setImageResource(iconRes)
        dragBarIcon.setImageResource(iconRes)
        btnThemeToggle.setImageResource(if (isDark) R.drawable.ic_theme_sun else R.drawable.ic_theme_moon)

        dragBar.setBackgroundColor(Color.parseColor(barBgHex))
        dragDivider.setBackgroundColor(Color.parseColor(dividerHex))

        val mutedColor = Color.parseColor(mutedHex)
        overlayBarTitle.setTextColor(mutedColor)
        btnCollapse.setTextColor(mutedColor)
        btnCloseOverlay.setTextColor(mutedColor)
        resizeHandle.setTextColor(mutedColor)
        capsuleTitle.setTextColor(Color.parseColor(textHex))
        overlayWebView.setBackgroundColor(Color.parseColor(cardBgHex))
        updateModeToggleAppearance()
    }

    private fun updateModeToggleAppearance() {
        btnModeToggle.text = if (isFocusableMode) "Type" else "Pass"
        val colorHex = when {
            isFocusableMode && isDarkTheme -> "#FAFAFA"
            isFocusableMode -> "#09090B"
            isDarkTheme -> "#A1A1AA"
            else -> "#52525B"
        }
        btnModeToggle.setTextColor(Color.parseColor(colorHex))
    }

    private fun syncThemeToWebView(isDark: Boolean) {
        val mode = if (isDark) "dark" else "light"
        val script = """
            (function(mode) {
              try { localStorage.setItem('theme', mode); } catch (e) {}
              var root = document.documentElement;
              root.classList.remove('light', 'dark');
              root.classList.add(mode);
              root.style.colorScheme = mode;
              window.dispatchEvent(new CustomEvent('floatnote-theme-sync', { detail: { theme: mode } }));
            })('$mode');
        """.trimIndent()
        overlayWebView.evaluateJavascript(script, null)
    }

    private fun setCollapsed(collapse: Boolean) {
        isCollapsed = collapse
        if (collapse) {
            setOverlayFocusable(false)
            expandedCard.visibility = View.GONE
            capsulePill.visibility = View.VISIBLE
            layoutParams.width = WindowManager.LayoutParams.WRAP_CONTENT
            layoutParams.height = WindowManager.LayoutParams.WRAP_CONTENT
        } else {
            capsulePill.visibility = View.GONE
            expandedCard.visibility = View.VISIBLE
            layoutParams.width = savedCardWidth
            layoutParams.height = savedCardHeight
        }
        updateOverlayLayoutSafe()
    }

    private fun setOverlayFocusable(focusable: Boolean) {
        isFocusableMode = focusable
        val baseFlags =
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN

        layoutParams.flags = if (focusable && !isCollapsed) {
            baseFlags
        } else {
            baseFlags or WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
        }

        updateModeToggleAppearance()
        updateOverlayLayoutSafe()

        if (focusable && !isCollapsed) {
            overlayWebView.requestFocus()
        } else {
            imm.hideSoftInputFromWindow(overlayWebView.windowToken, 0)
        }
    }

    private fun updateOverlayLayoutSafe() {
        try {
            windowManager.updateViewLayout(overlayRoot, layoutParams)
        } catch (_: Exception) {
        }
    }

    private fun buildNotification(): Notification {
        val manager = getSystemService(NotificationManager::class.java)
        val channel = NotificationChannel(
            CHANNEL_ID,
            "Floating Notes Overlay",
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = "Keeps your floating sticky note on screen over other apps"
        }
        manager?.createNotificationChannel(channel)

        val openAppIntent = PendingIntent.getActivity(
            this,
            1,
            Intent(this, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val collapseIntent = servicePendingIntent(2, ACTION_COLLAPSE)
        val closeIntent = servicePendingIntent(3, ACTION_CLOSE)

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle("FloatingNote Overlay Active")
            .setContentText("Tap to open workspace or toggle floating capsule")
            .setOngoing(true)
            .setContentIntent(openAppIntent)
            .addAction(0, "Bubble / Card", collapseIntent)
            .addAction(0, "Close", closeIntent)
            .build()
    }

    private fun servicePendingIntent(requestCode: Int, actionName: String): PendingIntent {
        return PendingIntent.getService(
            this,
            requestCode,
            Intent(this, FloatingOverlayService::class.java).apply { action = actionName },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    private fun readStatusBarFloorPx(): Int {
        val resId = resources.getIdentifier("status_bar_height", "dimen", "android")
        val dimenPx = if (resId > 0) resources.getDimensionPixelSize(resId) else 0
        return maxOf(dpToPx(44), dimenPx + dpToPx(8))
    }

    private fun dpToPx(dp: Int): Int {
        return (dp * resources.displayMetrics.density).toInt()
    }

    override fun onDestroy() {
        prefsListener?.let { prefs.unregisterOnSharedPreferenceChangeListener(it) }
        prefsListener = null
        CookieManager.getInstance().flush()
        try {
            windowManager.removeView(overlayRoot)
        } catch (_: Exception) {
        }
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
