# Keep kotlinx.serialization generated serializers
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt

-keepclassmembers class kotlinx.serialization.json.** {
    *** Companion;
}
-keepclasseswithmembers class kotlinx.serialization.json.** {
    kotlinx.serialization.KSerializer serializer(...);
}
-keep,includedescriptorclasses class com.launchpad.app.data.model.**$$serializer { *; }
-keepclassmembers class com.launchpad.app.data.model.** {
    *** Companion;
}
-keepclasseswithmembers class com.launchpad.app.data.model.** {
    kotlinx.serialization.KSerializer serializer(...);
}
