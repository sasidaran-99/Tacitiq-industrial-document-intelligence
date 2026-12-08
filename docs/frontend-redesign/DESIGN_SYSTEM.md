# Phase 1 design system

The dark navigation rail anchors location. Amber marks the selected destination with an inset bar and aria-current. Light work surfaces retain the existing modules' contrast during migration. The slotted T is an inline vector. Inter Variable is bundled locally for the shell. Technical shortcuts use Consolas or monospace.

Use frontend/src/ui/system.css for color, spacing, radius, shadow, focus and motion tokens. The rail is 254 px wide or 72 px compact. Below 960 px it becomes a modal drawer. Keep the CSS breakpoint aligned with the resize listener. Shell controls target 44 px height except the desktop search trigger. Reduced motion disables CSS transitions and repeating animations.

Use Button, IconButton, Dialog, Loading and ModuleBoundary from ui/controls. Dialog uses native modality, Escape and focus restoration. The drawer shares this primitive. Workspace composes navigation, page heading, API status, searchable module list, empty results and account details. Module metadata supplies titles and data limitations. Add specialized controls such as evidence panels, tables, chart legends and toasts as their workflows migrate. Legacy Tailwind classes and the public login retain their earlier styling.
