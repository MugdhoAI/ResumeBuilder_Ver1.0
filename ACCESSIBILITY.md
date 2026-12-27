# Accessibility guide

ResumeBuilder should be usable by job seekers who navigate with a keyboard, use a screen reader, enlarge text or rely on clear error messages. This guide lists checks for contributors who change the builder, analyzer, authentication or export flows.

## Forms and errors

- Give every field a visible label and connect help text and errors to the field in code.
- Do not use placeholder text as the only label.
- Explain errors in plain language and keep the entered resume data when validation fails.
- Move focus to an error summary after a failed submit, or to the first field that needs attention.
- Mark required fields in text, not with colour alone.

## Keyboard and focus

- Check that template choices, section controls, dialogs and export actions work with a keyboard.
- Keep a visible focus indicator on links, buttons and form controls.
- Return focus to the control that opened a dialog when the dialog closes.
- Avoid keyboard traps in rich text areas and drag based section ordering. Provide buttons as an alternative to dragging.

## Content and analysis results

- Use headings in order so screen reader users can scan the page structure.
- Present ATS scores and keyword findings as text, not only as charts, gauges or colour badges.
- Give uploaded file status, analysis progress and export completion a text announcement.
- Write link text that describes the destination, such as the template name or download format.

## Visual checks

- Test at 200 percent browser zoom and on a narrow phone screen.
- Check contrast for muted text, badges, focus states and disabled controls.
- Respect reduced motion preferences for page transitions and loading animations.
- Make sure resume previews do not hide the only copy of important instructions.

## Reporting a problem

Open an issue with the page, browser, assistive technology and steps to reproduce. Use sample resume data and remove phone numbers, email addresses and other personal details before posting screenshots or files.
