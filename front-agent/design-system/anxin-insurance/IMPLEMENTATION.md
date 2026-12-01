# Implementation decisions

Generated using the ui-ux-pro-max query `insurance commerce trustworthy modern`. The matched Minimalism & Swiss Style and Hero + Features + CTA direction fits the product. Original section order is retained. Wrapping Flex implements card columns because the user requires Flex throughout.

- Three themes use `html[data-theme=green|blue|purple]`, with semantic tokens in `src/styles/base.css`.
- Green uses #087f68 for readable white button text, blue #2563eb, purple #7c3aed. The generated blue/green palette is a recommendation; user-selected themes override it.
- Chinese system fonts replace remote font downloads for reliable local deployment.
- Motion: 180ms interaction feedback, 220ms route entry, 140ms route exit, staggered card keyframes, message arrival, loading pulse and drawer entry. Reduced motion disables movement and repeated pulses.
- Mobile uses a 750rpx source canvas with PostCSS conversion, media queries for 360px, 768px and short landscape windows, safe-area insets and 100dvh.
- Desktop cards: three columns above 1279px, two at 1279px and below, one at 767px. Mobile remains single column.
- Header wraps controls onto separate rows, retaining language and theme selectors in narrow English layouts.
- All business flows and API endpoints remain unchanged.

## Search verification

Design-system matched Minimalism & Swiss Style, Hero + Features + CTA and security blue + protected green. A broad Vue stack query returned zero matches; the narrower retry `component props` matched typed props, read-only props and behavior-focused component tests.
