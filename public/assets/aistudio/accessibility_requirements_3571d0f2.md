# Accessibility (a11y) & Usability Standards

## 1. Compliance Standard: WCAG 2.1 Level AA
To ensure equitable digital access for students, teachers, and guardians with visual, auditory, cognitive, or physical impairments:

1. **Color Contrast:** All text meets or exceeds a contrast ratio of 4.5:1 against its background (7:1 for headers).
2. **Keyboard Navigation:** All interactive elements (menus, buttons, forms, links) are navigable via Tab/Shift+Tab with visible focus rings (`ring-2 ring-primary`).
3. **Screen Reader Optimization:** Proper ARIA roles, landmark elements (`<header>`, `<nav>`, `<main>`, `<footer>`), and descriptive `alt` tags on all non-decorative images.
4. **Font Resizing Engine:** Client-side UI controls allowing visitors to scale font sizes from 100% to 150% without breaking layouts.
5. **No Flashing Content:** Eliminates animations exceeding 3 flashes per second to protect against photosensitive seizures.
