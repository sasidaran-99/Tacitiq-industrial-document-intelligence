# Dependency decisions

The only planned addition is @fontsource-variable/jetbrains-mono 5.3.1 (OFL-1.1, no runtime dependencies per npm metadata). Import the Latin variable face locally to render readings and identifiers consistently without a third-party font request. Retain Inter for interface copy. Use the existing SVG, Lucide and React stack for the graph and CSS for motion. No new graph, animation or state framework.

JetBrains Mono was installed as the only new project package. Prettier 3.6.2 (MIT, no package dependencies) ran once through npm exec to format changed files without adding a build or runtime dependency. The dashboard no longer imports Recharts. The existing package remains in the manifest for compatibility, but the production chart uses the lazy dashboard's own responsive SVG, timestamp scale and keyboard-operable inspection and zoom sliders.
