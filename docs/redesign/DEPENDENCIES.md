# Dependency decisions

The only planned addition is @fontsource-variable/jetbrains-mono 5.3.1 (OFL-1.1, no runtime dependencies per npm metadata). Import the Latin variable face locally to render readings and identifiers consistently without a third-party font request. Retain Inter for interface copy. Use the existing SVG, Lucide and React stack for the graph and CSS for motion. No new graph, animation or state framework.
