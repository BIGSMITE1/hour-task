# Raw Project Requirements

> Immutable archive of raw, unstructured project requirements captured during Phase 2 (`/agentic-context`).
> Append new timestamped sections below; never delete or overwrite prior entries.

<!-- Example:
## Raw Input — YYYY-MM-DD HH:MM UTC

Paste or write your raw project vision, problems, features, preferred stack, and constraints here...
-->


## Raw Input — 2026-12-17 09:19 UTC

> Source: `DRAFT.md`

# Project Requirements: HourTask – Dynamic Clock and To-Do List Web Application

## 1. Project Overview

I want to develop a modern, full-screen, web-based clock and to-do list application called **HourTask**.

The primary focus of HourTask should be its clock interface, featuring a visually appealing animated hourglass as its centerpiece. The application should synchronize automatically with the user's local time, using their system clock and timezone.

The overall design should be modern, visually immersive, lightweight, and interactive, with dynamic themes that change throughout the day.

## 2. Main Interface and Full-Screen Experience

When users open HourTask, the application should immediately display a full-screen clock interface.

The main screen should feature:

- A large, clearly visible digital clock.
- A visually appealing animated hourglass positioned at the center of the screen.
- A clean and modern layout that emphasizes the clock and hourglass.
- Smooth animations and transitions.
- A built-in sidebar containing the to-do list.
- A responsive design that works across different screen sizes.

The clock and hourglass should remain the primary visual elements of the application. The interface should not feel cluttered or overcrowded.

## 3. Automatic Time Synchronization

The clock must automatically synchronize with the user's local time.

Requirements:
- Use the system's current date and time.
- Automatically detect and follow the user's local timezone.
- Update the displayed time continuously.
- Ensure accurate time calculations and synchronization.
- Handle timezone changes appropriately.

The clock should work automatically without requiring users to configure their timezone manually.

## 4. Animated Hourglass

The hourglass is one of the most important visual elements of HourTask.

I want a realistic and visually appealing hourglass animation that represents the passage of time.

Requirements:

- Position the hourglass at the center of the main screen.
- Animate the sand continuously as it falls from the upper chamber to the lower chamber.
- Include smooth and realistic sand particle animations.
- Animate the sand accumulation in the lower chamber.
- Make the hourglass automatically flip after every 1 hour.
- Create a smooth, visually impressive flipping animation.
- Reset and restart the sand animation after each hourly cycle.
- Ensure that the animation remains synchronized with the actual clock.

The hourglass should not simply be a static illustration. Its sand movement, accumulation, and flipping animations should make it feel alive.

The animation should also be lightweight and optimized to avoid unnecessary CPU and GPU usage.

## 5. Dynamic Time-Based Themes

HourTask must have a dynamic theme system that automatically changes the application's appearance depending on the current local time.

I want each time period to have its own distinctive visual identity, including appropriate colors, backgrounds, lighting effects, animations, and atmospheric details.

The following themes should be implemented:

### Early Morning – Dawn
- Soft pastel colors.
- Gentle sunrise lighting.
- Subtle glowing effects.
- Calm and refreshing atmosphere.
- Smooth transitions that simulate the beginning of a new day.

### Morning
- Bright and refreshing colors.
- Warm natural lighting.
- Soft sunlight effects.
- A clean and energetic atmosphere.

### Noon
- Bright, vibrant colors.
- Stronger sunlight effects.
- Clean and minimal visual elements.
- A lively daytime atmosphere.

### Afternoon
- Warm orange and golden tones.
- Soft sunlight and shadows.
- Subtle atmospheric animations.
- A relaxing afternoon atmosphere.

### Evening – Sunset
- Orange, pink, purple, and golden gradients.
- Beautiful sunset-inspired lighting.
- Smooth transitions between warm and darker colors.
- A peaceful and relaxing atmosphere.

### Night
- Deep blue, navy, and dark purple tones.
- Subtle stars and glowing elements.
- Gentle ambient lighting.
- A calm nighttime atmosphere.

### Late Night – Midnight
- Dark and minimal colors.
- Subtle moonlight effects.
- Very gentle background animations.
- A quiet and immersive atmosphere.

### Automatic Theme Transitions

The theme system must automatically determine which theme to display based on the user's local time.

Important requirements:

- Automatically switch themes when the corresponding time period begins.
- Include smooth animated transitions between themes.
- Avoid sudden changes in background colors or interface elements.
- Animate background gradients, lighting, and atmospheric elements where appropriate.
- Ensure that all animations complement the current theme.
- Avoid excessive visual effects that could negatively affect performance.

You may improve or expand the theme system with additional creative details, provided that the interface remains consistent and visually appealing.

## 6. Built-in To-Do List

HourTask must include a fully functional to-do list accessible through a sidebar.

The sidebar should have a modern and clean design that complements the main clock interface.

I want the to-do list to include the essential features commonly found in modern productivity applications.

### Core Features

- Create new tasks.
- Edit existing tasks.
- Delete tasks.
- Mark tasks as completed.
- Unmark completed tasks.
- Display pending and completed tasks.
- Assign task priorities.
- Add task descriptions.
- Set due dates and deadlines.
- Organize tasks into categories or groups.
- Search and filter tasks.
- Sort tasks by priority, deadline, or creation date.

### Additional Productivity Features

Implement other useful features commonly found in modern to-do list applications, such as:

- Task priority indicators.
- Overdue task indicators.
- Today's tasks section.
- Upcoming tasks section.
- Completed tasks section.
- Task progress tracking.
- Task counters.
- Daily task organization.
- Empty states with appropriate illustrations or messages.
- Smooth interactions when creating, completing, or deleting tasks.

You may introduce additional lightweight productivity features that improve the overall user experience.

### Sidebar Behavior

- The to-do list should be accessible through a sidebar.
- The sidebar should open and close smoothly.
- It should not interfere with the main clock and hourglass.
- The sidebar should have a clean and organized layout.
- Its appearance should adapt to the currently active time-based theme.
- Ensure that it remains usable on smaller screens.

## 7. Picture-in-Picture (PiP) Mode

HourTask must include a Picture-in-Picture mode.

This is an important feature, and I want it to resemble the borderless Picture-in-Picture experience of YouTube videos.

### PiP Requirements

When users activate PiP mode:

- Display the actual HourTask clock and animated hourglass inside the PiP window.
- Both the clock and hourglass must remain clearly visible.
- Preserve the hourglass's sand animations.
- Keep the displayed time synchronized with the main application.
- Maintain the active time-based theme where supported.
- Ensure that the PiP window remains functional independently of the main application view.

### Borderless PiP Design

The PiP window must have a completely borderless appearance, similar to YouTube's floating Picture-in-Picture video player.

Specifically:

- No visible borders.
- No unnecessary window frames.
- No decorative container surrounding the clock.
- No excessive padding.
- No unnecessary interface elements.
- A clean, floating presentation.

The goal is to make the PiP window look like a small, floating HourTask clock rather than a traditional application window.

Prioritize the actual clock and animated hourglass in this mode.

If browser-native Document Picture-in-Picture APIs are used, account for browser compatibility and their limitations. Do not assume that every browser supports a completely frameless native PiP window. Provide the closest practical implementation without compromising the requested appearance.

## 8. UI/UX and Visual Design

The overall design should feel modern, polished, and visually immersive.

Design priorities:

- Full-screen experience.
- Minimalist and modern interface.
- Beautiful typography.
- Smooth animations.
- Consistent spacing and alignment.
- High-quality color combinations.
- Subtle shadows and lighting effects.
- Responsive layouts.
- Consistent design across all themes.
- Smooth transitions between interface states.

Pay particular attention to the hourglass because it is the application's primary visual identity.

The interface should feel like a dedicated time-management application rather than an ordinary clock website.

Avoid unnecessary UI elements and excessive visual effects.

## 9. Technology Stack

Use the following technologies for development.

**Frontend Framework**
- React JS
- Vite

**Programming Language**
- TypeScript

**CSS Framework**
- Tailwind CSS

**Libraries and Dependencies**

You may choose additional lightweight libraries for the following purposes:

- Clock and time management.
- Hourglass rendering and animation.
- Smooth transitions and animations.
- Icons.
- Date and timezone handling, if necessary.

I want you to research and select appropriate existing libraries whenever they can simplify development.

Prioritize lightweight dependencies and avoid unnecessarily heavy packages.

Do not introduce large libraries when a simple native implementation would be sufficient.

## 10. Code Quality and Development Principles

The codebase must be clean, readable, maintainable, and properly organized.

Apply the following software engineering principles wherever appropriate:

- **KISS (Keep It Simple, Stupid):** Keep implementations straightforward and avoid unnecessary complexity.
- **DRY (Don't Repeat Yourself):** Reuse components, functions, and logic whenever appropriate.
- **SOLID Principles:** Maintain clear responsibilities and properly structured components and modules.
- **Separation of Concerns:** Keep UI components, application logic, time calculations, animations, and task management properly separated.
- **Reusability:** Create reusable components and utilities.
- **Maintainability:** Make the code easy to understand, debug, and extend.
- **Performance Optimization:** Avoid unnecessary rendering, excessive animations, and inefficient calculations.

Use TypeScript properly, including meaningful interfaces, types, and reusable definitions.

Avoid:
- Unnecessary code duplication.
- Monolithic components.
- Excessive dependencies.
- Poorly structured files.
- Unnecessary abstractions.
- Unused code and packages.
- Hardcoded values when reusable configurations are more appropriate.

The project structure should support future improvements and additional features.

## 11. Testing and Quality Assurance

Although HourTask is primarily a static frontend application, basic testing and quality assurance must still be performed.

Implement appropriate testing methods, including:

### Build Testing
- Run the production build.
- Verify that the application builds successfully.
- Check for build errors and warnings.

### TypeScript Validation
- Run TypeScript type checking.
- Ensure there are no unexpected type errors.
- Properly define component props, interfaces, and application data types.

### Basic Functional Testing
Test the following features:

- Clock synchronization with local system time.
- Automatic theme switching.
- Hourglass sand animation.
- Hourglass flipping after every hour.
- To-do list creation and editing.
- Task completion and deletion.
- Task filtering and organization.
- Sidebar interactions.
- Picture-in-Picture functionality.

### Additional Testing

You may introduce lightweight testing tools, such as Vitest and React Testing Library, if appropriate.

Prioritize testing the application's essential functionality without introducing unnecessary testing complexity.

## 12. Final Development Expectations

Develop HourTask as a complete, functional, and visually polished web application.

The most important priorities are:

1. A beautiful full-screen clock interface.
2. A visually impressive animated hourglass positioned at the center.
3. Accurate synchronization with the user's local system time.
4. Automatic time-based themes with smooth transitions and animations.
5. A fully functional modern to-do list accessible through a sidebar.
6. A borderless Picture-in-Picture mode displaying both the actual clock and hourglass.
7. Lightweight libraries and optimized application performance.
8. Clean, maintainable, and properly structured TypeScript code.
9. Successful production builds and basic functional testing.

**Important:** Do not treat the hourglass as an ordinary decorative element. It is one of the core features and should receive particular attention during implementation.

The Picture-in-Picture feature is equally important. It must display the actual HourTask clock and animated hourglass clearly, with a borderless floating appearance similar to YouTube's Picture-in-Picture experience.

Take the initiative in making reasonable design and implementation decisions. You may introduce additional creative improvements, animations, and lightweight features that enhance the overall experience, as long as they remain aligned with the project's original vision.

The final result should be a modern, immersive, lightweight, and fully functional time-management application called **HourTask**.
