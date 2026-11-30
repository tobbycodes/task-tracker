# Task Tracker Redesign

## What I Changed and Why

I changed the colors, layout, and spacing based on the design reference we chose in our group. My main reason for moving away from the previous design was to improve accessibility and make the task tracker more visually attractive. Specifically, I updated the interface to include:

- **Color Palette & Layout:** Replaced the old layout with a warm cream background (`#fcf8ef`), a near-white task panel (`#fffdf9`), and a centered `904px` layout using clean fonts (Arial/Helvetica) and custom inline SVG icons.
- **Summary Cards & Quick Stats:** Added four color-coded summary cards (**Total Tasks**, **In Progress**, **Overdue**, and **Completed**) alongside a Quick Stats panel with a circular progress ring. Instead of using hard-coded numbers, all counts and completion percentages calculate dynamically from our live task list.
- **Add-Task Modal:** Updated the **Add task** button to open a centered native `<dialog>` popup with a dimmed backdrop, matching our second reference image. It automatically focuses on the task input, prevents blank submissions, and closes via the **Cancel** button, close icon, or the `Escape` key.
- **Task Table & Search:** Kept our existing `/api/tasks` endpoints working for creating, editing, completing, deleting, and filtering tasks, while making the search field functional so users can filter tasks by title.
- **Mobile Responsiveness:** Added CSS breakpoints (at `860px`, `620px`, and `380px`) so the dashboard stacks cleanly and converts wide table rows into compact, readable cards on phone screens down to `320px`.

## AI Tools and Prompts Used

### Tools Used
- **Copilot assistant in VS Code** to inspect and update the React component and CSS.
- **Gemini** for improving the writing for the readme and commit message.


### Prompts Used
1. *"You are a senior React developer helping me upgrade my task tracker to match the uploaded design image above. I'm returning to React after time away and want to build my understanding as we go, so your explanations should be clear enough for me to learn from.

Attached is the target design image. Use it as the single source of truth for visual design: match its colors, spacing, layout, typography, and overall interface as closely as possible.

Below is my current `TaskList` component. Update it so the interface matches the image and the functionality works correctly:

[Paste your TaskList component code here]

The task tracker must support these functions, and only these:
- **Add** a new task
- **Edit** an existing task
- **Complete** (toggle) a task
- **Delete** a task
- **Filter** tasks (by the states the image shows, such as all, active, and completed)

Do not add any feature, control, or element that does not appear in the image.

Make the layout responsive across desktop, laptop, and mobile screen sizes, and verify that it adapts cleanly at each breakpoint without broken alignment or overflowing content.

Deliver your response in this order:
1. **The complete updated code**, ready to paste into my project, with any new dependencies or setup steps listed first.
2. **What you changed and why**, covering the design matching, the functional fixes, and the responsiveness approach, with the React concepts behind each change explained in plain terms.
3. **How you checked your code**, meaning the specific steps or tests you used to confirm the add, edit, complete, delete, and filter functions work and that the layout matches the image at each screen size.
4. **One thing you got wrong or were uncertain about** in your first pass, and how you corrected it or how I should verify it myself."*

2. *"When "add task" is clicked, so it should show up as a pop up on the site like the image above. Considering the errors we identified in the code, fix it and explain everything step by step to me"*


## How I Checked the AI's Code

- **Build & Syntax Checks:** Ran `npm run build` to verify that the JSX and CSS compiled cleanly without errors.
- **Feature & Modal Testing:** Tested creating, editing (title, priority, and due date), completing, deleting, filtering, and searching tasks in the browser. For the modal, verified that empty spaces could not be submitted and tested closing it with **Cancel**, the close icon, and the `Escape` key.
- **Responsive Screen Testing:** Checked the layout across desktop and mobile widths (`1280px`, `900px`, `620px`, `390px`, and `320px`) to confirm nothing overflowed horizontally and the modal resized properly on small screens.

## One Thing AI Got Wrong

At first, everything seemed to work fine, but when I tested the app closely, I noticed it missed several edge cases—such as preventing empty tasks, handling mobile responsiveness, and closing the modal with the `Escape` key (since it relied only on the native `cancel` event). The AI couldn't catch these issues on its own, so I had to point them out directly and prompt it to fix them