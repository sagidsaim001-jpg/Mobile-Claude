# Keep the annotated JavaScript bridge methods visible to WebView.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
