# Operational design language

Use src/ui/tokens.css as the semantic palette. Background #090F1B, surface #111C2E, elevated #1B2A40, interactive and asset #38BDF8, assistant and document #2DD4BF, graph and procedure #A78BFA, warning and incident #FBBF24, critical and failure mode #F87171, primary text #E8EFF8 and secondary #94A3B8. Pair every color with text or an icon. Contrast mode strengthens borders and secondary type.

Inter handles UI copy. JetBrains Mono handles measurements, timestamps and IDs. Use 4, 8, 12, 16 and 24px spacing, 6/10/18px corners, flat, floating and dialog shadows, and layers 4/20/100. Use 150/210/280ms eased feedback, disabled for reduced motion.

Reuse Button, IconButton, Dialog, Panel, Metric, Switcher, Select and State. Origin in ui/precision.tsx owns Registered, Simulated/Sample, Heuristic extraction, Mock OCR, AI-generated, Rule-based (offline), Verified source and Predictive estimate. Apply attribution only when supported. A matched filename does not verify an answer. Preserve unknown provenance in text.
