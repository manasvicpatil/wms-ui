# AI Usage Disclosure

## Tools Used

- **Claude (Anthropic, Claude Opus 5.5):** Used as a coding assistant through the Claude application, with access to a Linux development workspace for writing code, installing dependencies, running servers, executing tests, and reviewing application behaviour.

No other AI tools were used.

## Project Approach and Development Process

The project was developed through an iterative process, beginning with the interpretation of the business requirements and translating them into the application's functional design.

The initial focus was on establishing the warehouse workflow, defining the relationships between pallets and storage locations, and determining how loading, unloading, occupancy tracking, and user permissions should operate.

The implementation was divided into smaller functional components, with each component developed and reviewed against the expected behaviour. Claude was used as a coding assistant, primarily for lengthy and repetitive implementation tasks, boilerplate, and test scaffolding.

The development process involved:

- Translating business requirements into application workflows and validation rules.
- Establishing the database structure, entity relationships, and data constraints.
- Defining backend services, API behaviour, and role-based access controls.
- Developing the frontend around the warehouse map, operational workflows, and dashboard.
- Reviewing implementation details and refining functionality where behaviour did not match the requirements.
- Iteratively identifying and correcting functional, validation, performance, and responsive-design issues.
- Testing the application across different user roles and scenarios.
- Configuring and verifying the hosted deployment.

Technical decisions and feature specifications were established based on the project requirements, while AI assistance was used to accelerate code implementation. The application evolved through multiple rounds of implementation, testing, debugging, and refinement.

## Requirements Analysis and Application Design

Before implementation, I worked through the business requirements and established the application's core behaviour.

Some of the important design decisions included:

- Treating A1 as a transient point rather than a permanent storage location.
- Defining a total warehouse capacity of 24 locations.
- Maintaining unloaded pallets as historical records rather than deleting them.
- Restricting user management to administrators, with account creation limited to auditor and technician roles.
- Calculating historical occupancy using pallet lifetimes rather than relying only on current stock.

These decisions were important because they affected the database structure, validation logic, API implementation, and dashboard calculations.

I used these requirements to guide the implementation of the Django backend and React frontend.

## Backend and Frontend Implementation

I worked through the application's main components and their expected behaviour, using Claude to assist with implementation.

### Backend

The backend was developed using Django and included:

- Database models and relationships.
- Database constraints and migrations.
- Grid data migration.
- Token-based authentication.
- Role-based permissions.
- Loading and unloading services.
- Location hold functionality.
- Dashboard and occupancy-history APIs.
- User administration.
- Demo data seeding and resetting utilities.

I reviewed the important backend files, including `warehouse/models.py`, `warehouse/services.py`, `accounts/permissions.py`, and the API views.

I paid particular attention to ensuring that business rules were enforced on the backend rather than relying exclusively on frontend validation.

### Frontend

The frontend was implemented using React, TypeScript, Material UI, and custom components.

I worked through the requirements for:

- Warehouse floor-plan visualisation.
- Location selection and details.
- Loading and unloading workflows.
- Location holds.
- Dashboard metrics and historical occupancy.
- Role-specific filters and user administration.
- Profile management.
- Responsive navigation and mobile layouts.

I also reviewed how the frontend interacted with the Django APIs and how application errors were presented to users.

## Testing, Debugging and Verification

I treated testing as an important part of development rather than relying solely on whether the application appeared to work.

### Backend testing

Ran `python manage.py test`.

The initial suite contained 26 API tests covering:

- Permissions for each user role.
- Validation rules.
- Occupied-location conflicts.
- Duplicate pallet conflicts.
- Stale data conflicts.
- Offline-shuttle conflicts.
- Token expiry and revocation.
- User administration.
- Seed idempotency.
- Historical occupancy consistency.

After introducing additional functionality, seven more API tests were added, bringing the total to 33 passing tests.

### Database and data consistency

I verified the behaviour of database migrations and demo data initialization.

- Ran `migrate` and `seed_demo` twice against a fresh SQLite database.
- Checked that the second execution did not modify stock or create duplicate users.
- Reviewed the seven-day occupancy history.
- Verified that each day's occupied, free, and on-hold locations accounted for the total capacity of 24.
- Checked that today's historical occupancy matched the live stock count.

### End-to-end testing

I started the backend and frontend using the evaluator's expected configuration:

- `runserver --noreload`
- `npm start`
- `HOST` and `PORT` environment variables.
- `EVAL_*` environment variables.

The initial Playwright suite contained 15 tests. I ran the suite three consecutive times against the same database, with all tests passing each time.

I also checked that the stock count returned to its original value after the test runs, confirming that test cleanup was working correctly.

After additional features were implemented, three more Playwright tests were added, bringing the total to 18. The updated suite passed twice consecutively.

Other checks included:

- Confirming that the JSON reporter respected `PLAYWRIGHT_JSON_OUTPUT_FILE`.
- Running `tsc -b`.
- Running `vite build`.
- Reviewing `manage.py check --deploy`.

## Debugging and Improvements

During development, I encountered and investigated several issues.

### 1. Load dialog validation

A Playwright test exposed an issue where editing a field caused its server-side error to be set to `undefined` instead of removing the error.

Because server errors were merged over client-side errors, this prevented the client validation messages for barcode and quantity from appearing.

I traced the issue to the error-handling logic and directed the correction to delete the corresponding error key. The validation behaviour was subsequently rechecked.

### 2. Mobile responsiveness

During mobile testing at 390 px, I identified that the header wrapped onto two lines.

I worked through the layout changes required to:
- Display the sign-out control as an icon on smaller screens.
- Truncate the user chip.
- Keep the warehouse grid within the screen width.
- Make the details panel accessible by automatically scrolling it into view when a location is selected.

### 3. Frontend performance

I reviewed the frontend bundle size and identified that the dashboard and users page did not need to be loaded immediately.

The implementation was changed to lazy-load these pages, reducing the initial bundle size from approximately 1 MB to 560 kB.

### 4. Dependency management

I reviewed the dependency installation requirements and separated `psycopg` and `gunicorn` into `requirements-deploy.txt`.

This allowed local evaluation to install pure-Python dependencies without requiring a PostgreSQL binary build for the evaluator's Python version.

## UI Design and Redesign

After the core functionality was implemented, I focused on improving the application's visual quality and usability.

I established a visual direction based on:
- Frosted-glass styling.
- Neutral colours with a single accent colour.
- Consistent typography.
- A clean navigation system.
- Consistent branding.

The redesign included:

- A centralised theme in `src/theme.ts`.
- An original SVG logo and favicon.
- Bundled Geist fonts.
- A glass-style navigation bar with an account menu.
- Redesigned metric cards.
- A recent activity feed.
- A password visibility toggle.
- Consistent styling across all application pages.

I reviewed screenshots at 1440 px and 390 px and identified two additional visual defects:

- The theme's radius unit was being multiplied incorrectly, causing rounded cards to appear pill-shaped.
- The floor-plan card extended a few pixels beyond the mobile screen width.

Both issues were corrected and the layouts were reviewed again.

## Additional Features and Enhancements

After reviewing the initial implementation, I identified further improvements that would make the application more complete and practical.

These included:

- Location holds displayed in yellow.
- Profile management options.
- An on-hold series in the occupancy chart.
- Dashboard filters for administrators and auditors.
- CSV export.
- Removal of the duplicate sign-out button.
- Corrected tab shadows.
- A hamburger navigation menu for mobile screens.
- Reduced empty space on wider screens.

I also considered whether additional shuttles should be introduced. Since the original brief specified a single shuttle, I retained the single-shuttle design rather than adding unnecessary functionality. This decision was documented in `DESIGN.md`.

### Additional testing and debugging

The additional functionality was accompanied by seven API tests and three Playwright tests.

During verification, I identified several issues:

- The demo seed initially created no sample holds because every location had previously been used. The condition was changed to require the location to remain empty throughout the entire hold window.
- The hold form's native `required` validation prevented the application's own validation message from appearing. This was corrected.
- A Playwright locator targeting "Reason" was also matching the quick-reason chip group. The locator was refined to target the intended element.

The updated application passed all 33 API tests and all 18 Playwright tests.

## Dashboard Chart Redesign

I also worked on redesigning the original stacked Recharts bar chart using a reference image.

The new design uses a custom diverging pill chart:

- Occupied locations extend upwards.
- Locations on hold extend upwards.
- Free locations extend downwards.
- Users can navigate between weeks using pagination.

This required a new `/api/occupancy-history/` endpoint, an additional API test, and pagination assertions in the dashboard E2E test.

The implementation no longer required Recharts, so the dependency was removed.

During screenshot review, I identified that a single on-hold location appeared as a flat dash. The minimum pill height was adjusted to equal its width, ensuring that even a single location remained visible as a dot.

The dashboard grid was also rearranged to align the bottoms of its columns.

## Deployment and Configuration

I personally handled the hosted deployment using:

- **Neon:** Database hosting.
- **Render:** Django backend hosting.
- **Vercel:** React frontend hosting.

My deployment work included:

- Creating and configuring the database.
- Creating the Render web service.
- Setting up the Vercel project.
- Configuring environment variables.
- Connecting the frontend to the hosted backend.
- Configuring CORS.
- Selecting the hosted demo passwords.

After deployment, I verified:

- `/health/` returned a successful response.
- CORS allowed only the configured Vercel origin.
- The built frontend correctly referenced the Render API.
- The latest endpoints, including location holds and occupancy history, responded successfully.

## Remaining Limitations

I also identified and documented the following limitations:

- Free Render instances can experience cold starts.
- Testing was performed using Python 3.13 and Node 22 only.
- SQLite serialises concurrent writes through database locks rather than `select_for_update`.
- The database constraint covers the race-condition path, but true concurrent requests were not subjected to load testing.

## My Understanding and Personal Review

I personally set up the application on my MacBook using the README instructions, signed in using all three user roles, and ran `npm test` against my local servers.

I reviewed the main backend implementation:

- `warehouse/models.py`
- `warehouse/services.py`
- `accounts/permissions.py`
- API views.

I also reviewed the main frontend components:

- `MapPage`
- `DashboardPage`
- `LoadDialog`
- `HoldDialog`

I can explain the application's important technical and business logic, including:

- How warehouse locations and pallet occupancy are represented.
- How loading, unloading, and location holds are validated.
- How backend permissions enforce role-based access.
- How occupancy history is calculated using pallet lifetimes.
- How dashboard metrics and filters work.
- How the frontend communicates with the Django API.
- How the database constraints help maintain data consistency.
- How the application is deployed and configured.

## Areas I Am Continuing to Improve

One area I am actively improving is writing reliable Playwright tests, particularly when application data changes between test runs.

I understand the existing test suite and its assertions, but I want to become more confident in independently designing robust end-to-end tests for applications involving dynamic data.

## Summary of AI Assistance

Claude was used as a coding assistant to accelerate implementation, particularly for repetitive code, boilerplate, and test scaffolding.

I was responsible for understanding the project requirements, defining the expected application behaviour, making technical and design decisions, specifying features, reviewing the implementation, identifying issues, directing corrections, testing the application, and configuring the deployment.

The final application was developed through an iterative process of requirement analysis, implementation, review, debugging, and verification, with AI assisting in the code-writing process.
