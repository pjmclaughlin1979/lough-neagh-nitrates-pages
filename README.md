# Nitrate Monitoring Station Trends

This directory is a deployable ArcGIS Nova app bundle.

Upload the entire directory to your web server. The entry file is `index.html`; do not upload only the entry file.

This bundle opens with anonymous ArcGIS access. Every referenced resource must be public.

The `design` folder holds this app's look as a design package, for other tools or for bringing it back into ArcGIS Nova. The page does not load it.

ArcGIS Nova adds no ArcGIS token, authorization header or client secret to the generated text files. User-provided images are copied as binary content; review them before publishing. If the app is edited in ArcGIS Nova after this bundle is created, run Deploy app again to create a fresh deployable snapshot.
