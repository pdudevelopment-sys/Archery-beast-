# Archery Beast App - QA Test Functions by Screen

**Generated:** January 27, 2026  
**App Version:** 1.0.0

---

## 📱 MAIN NAVIGATION SCREENS (Tabs)

### 1. **HOME SCREEN** (`index.tsx`)
#### Primary Functions:
- ✅ Display greeting and motivational message
- ✅ Show "Start New Session" CTA button
- ✅ Calculate and display stats:
  - Total sessions completed
  - Total shots fired
  - Average score per shot
- ✅ Render progress trend chart (last 7 sessions)
  - Bar heights based on score performance
  - Color-coded bars (red to gold gradient)
- ✅ Profile icon navigation (header right)
- ✅ Settings icon navigation (header right)

#### Key Interactions:
- Tap "Start New Session" → Navigate to `/new-session`
- Tap profile icon → Navigate to profile screen
- Tap settings icon → Navigate to settings screen
- View progress chart with dynamic height scaling

---

### 2. **COURSES SCREEN** (`courses.tsx`)
#### Primary Functions:
- ✅ Display "Create New Course" button
- ✅ List all saved courses with:
  - Course name
  - Location (if available)
  - Number of targets
  - Thumbnail target icon
- ✅ Course expansion (collapse/expand)
- ✅ Calculate course stats:
  - Number of sessions played
  - Total shots
  - Average score per shot
  - Per-target averages
- ✅ Display target breakdown when expanded
- ✅ Show session history for each course

#### Key Interactions:
- Tap "Create New Course" → Navigate to `/create-course`
- Tap course card → Expand/collapse target details
- Tap "Shoot" → Show difficulty selector modal
- Tap "Edit" → Navigate to `/create-course?courseId=X`
- Tap "Delete" → Confirm deletion alert
- Select hold time difficulty (intermediate/advanced)
- Select beast mode difficulty (intermediate/advanced)

#### Modals:
- Difficulty selector modal with two dropdowns:
  - Hold Time Difficulty (intermediate/advanced)
  - Beast Mode Difficulty (intermediate/advanced)

---

### 3. **EQUIPMENT SCREEN** (`equipment.tsx`)
#### Primary Functions:
- ✅ Display equipment profiles in cards
- ✅ Show profile details:
  - Profile name
  - Default badge (if marked default)
  - Bow type, brand, model
  - Draw weight
  - Arrow brand, model
- ✅ Calculate and display ballistics:
  - Arrow speed (FPS)
  - Kinetic energy (ft-lbs)
  - Momentum (slug-fps)
- ✅ Profile action buttons:
  - Set Default (if not already default)
  - Duplicate profile
  - Delete profile (with confirmation)

#### Key Interactions:
- Tap "+" button → Navigate to `/edit-equipment`
- Tap profile card → Navigate to `/edit-equipment?id=X`
- Tap "Set Default" → Update default profile
- Tap "Duplicate" → Create copy with "(Copy)" suffix
- Tap "Delete" → Confirm deletion alert
- Loading state (ActivityIndicator) while saving

---

### 4. **HISTORY SCREEN** (`history.tsx`)
#### Primary Functions:
- ✅ View Mode Toggle: "Calendar" vs "List"
- ✅ Calendar view:
  - Month/year header with navigation arrows
  - 7-day week row (Sun-Sat)
  - Days with sessions marked with dot
  - Current date highlighting
  - Selected date highlighting
- ✅ List view:
  - Sessions sorted by date (newest first)
  - Expandable session cards
- ✅ Session details:
  - Course name
  - Date/time
  - Duration (hours:minutes format)
  - Number of targets
  - Shooter count
  - Session total score
- ✅ Per-target breakdown when expanded
  - Target number and distance
  - Individual shooter scores
  - Score color coding
- ✅ Pagination arrows for calendar navigation

#### Key Interactions:
- Tap view mode toggle → Switch between calendar/list
- Tap calendar date → Select and show sessions for that date
- Tap month arrows → Navigate to previous/next month
- Tap session card → Expand/collapse target details
- Tap delete icon → Confirm deletion alert
- Tap target row → Show shooter breakdown

#### Special Features:
- Color-coded scores (green for high, red for low)
- Session duration formatting
- Multi-shooter handling

---

### 5. **PROFILE SCREEN** (`profile.tsx`)
#### Primary Functions:
- ✅ Profile header with:
  - User avatar (image or default icon)
  - User name (editable)
  - Edit hint text
- ✅ Avatar upload functionality
  - Tap to change photo
  - Launch image picker
  - Crop to 1:1 aspect ratio
- ✅ Lifetime statistics:
  - Total sessions
  - Total shots
  - Personal best score
  - Sessions this month
- ✅ Timer feedback settings section
  - Audio toggle
  - Vibration toggle
  - Volume slider
  - Delay before hold input (5 sec default)

#### Key Interactions:
- Tap avatar → Launch image picker
- Tap user name → Enable edit mode with TextInput
- Submit edited name → Save to AsyncStorage
- Toggle audio feedback
- Toggle vibration feedback
- Adjust volume slider (0-1 range)
- Adjust delay slider

---

### 6. **SETTINGS SCREEN** (`settings.tsx`)
#### Primary Functions:
- ✅ Expandable sections:
  1. **Profile Settings**
     - User name edit
     - Contact email edit
     - Profile image picker
  2. **Session Defaults**
     - Preferred mode (walking/static line)
     - Default distance unit (yards/meters)
     - Default course target count (1-100)
     - Auto-save summaries toggle
  3. **Scoring & Display**
     - Show score color legend toggle
     - Show hold time in history toggle
     - Show beast mode in history toggle
     - High contrast theme toggle
  4. **Timer Feedback**
     - Audio enabled toggle
     - Vibration enabled toggle
     - Delay before hold slider
     - Tone type selector
     - Vibration intensity dropdown
     - Vibration pattern selector
  5. **Data Management**
     - Export backup button
     - Import backup button
     - Clear cached media button
     - Reset dummy data button
  6. **Notifications**
     - Session reminders toggle
     - Haptics on actions dropdown

#### Key Interactions:
- Tap section header → Expand/collapse section
- Tap edit buttons → Open modal with TextInput
- Submit edits → Save to AsyncStorage
- Toggle switches → Update settings immediately
- Adjust sliders → Update values in real-time
- Tap "Export Backup" → Generate JSON backup
- Tap "Import Backup" → Select and restore backup file
- Tap "Clear Cache" → Remove cached media files
- Tap "Reset Dummy Data" → Clear and reseed

#### Modals:
- Name edit modal
- Email edit modal
- Target count edit modal
- Color selector modal (with color swatches)

---

## 🎯 SESSION CREATION & ACTIVE PLAY

### 7. **NEW SESSION SCREEN** (`new-session.tsx`)
#### Primary Functions:
- ✅ Session type selection:
  - Pre-saved course (course selector dropdown)
  - Build-as-you-shoot (custom name input)
- ✅ Shooter management:
  - Add/remove shooters (max 20)
  - Edit shooter names
  - Upload shooter photos
  - Randomize shooter order button
  - Assign colors automatically
- ✅ Game mode toggles:
  - Beast Mode Enable/Disable
  - Random Hold Time Enable/Disable
- ✅ Difficulty selectors (when course selected):
  - Hold Time Difficulty (intermediate/advanced)
  - Beast Mode Difficulty (intermediate/advanced)
- ✅ Equipment profile selector
  - Default profile auto-selected
  - Dropdown to choose alternative
- ✅ "Start Session" button validation:
  - Requires at least 1 shooter
  - Requires course name (if not using preset course)
  - Requires course selection or custom name

#### Key Interactions:
- Select course from dropdown → Show course details
- Tap "Add Shooter" → Add new shooter (up to 20)
- Tap "Remove Shooter" → Delete from list (keep ≥1)
- Edit shooter name → TextInput field
- Tap shooter photo area → Launch image picker
- Tap "Randomize Order" → Shuffle shooters and colors
- Toggle Beast Mode switch
- Toggle Random Hold switch
- Adjust difficulty dropdowns
- Select equipment profile
- Tap "Start Session" → Navigate to `/active-session`

---

### 8. **ACTIVE SESSION SCREEN** (`active-session.tsx`)
#### Primary Functions:
- ✅ Target display:
  - Current target number/distance
  - Target brand and animal type
  - Target navigation arrows (prev/next)
  - "Add Target" button (build-as-you-shoot mode)
- ✅ Shooter rotation:
  - Display current shooter
  - Highlight shooters who've shot
  - Cycle to next shooter automatically
- ✅ Hold timer system:
  - Timer countdown display
  - Start hold button
  - Visual progress bar
  - Audio/haptic feedback on hold completion
- ✅ Score input:
  - Score selection buttons (0, 5, 8, 10, 11, 12, 14)
  - Hold time display
  - Stance challenge generation
  - Beast mode challenge display
- ✅ Photo capture:
  - Take score card photo (optional)
  - Upload from gallery
- ✅ Session controls:
  - Next target button
  - Abandon session button (with confirmation)
  - Complete session button

#### Complex Features:
- **Stance Challenges**: Random stance (two-feet, one-foot, both-knees, etc.)
- **Beast Mode**: Random exercise challenge with reps
- **Random Hold Time**: Dynamic hold times based on difficulty
- **Build-as-you-Shoot**: Add new targets mid-session
  - Distance input
  - Target brand selector
  - Animal type selector
- **Score Confirmation**: Visual animation on score recording

#### Key Interactions:
- Tap target arrows → Navigate to previous/next target
- Tap "Add Target" (build mode) → Show target creation form
- Tap current shooter → Cycle to next shooter
- Tap "Start Hold" → Begin timer countdown
- Tap score button → Record shot and advance
- Tap camera icon → Launch image picker or camera
- Tap "Next Target" → Move to next target (skip if no shots)
- Tap "Finish Session" → Navigate to summary
- Tap "Abandon" → Confirm and return home

#### Modals:
- Add target modal (build-as-you-shoot)
- Animal type picker modal
- Brand suggestions dropdown

---

### 9. **ACTIVE STATIC-LINE SCREEN** (`active-static-line.tsx`)
#### Primary Functions:
- ✅ Static-line specific UI:
  - Fixed distance (no target cards)
  - Round-by-round scoring
  - Shooter tabs for round management
- ✅ Score entry:
  - Standard scoring (0-13) or Vegas (X, 10, 9, 8, 7, 6)
  - Input boxes for each shot in round
  - Submit round button
  - Round total calculation
- ✅ Round management:
  - Current round display
  - Previous rounds visible
  - Rounds per shooter shown
- ✅ Session controls:
  - Complete session button
  - Abandon session button

#### Key Interactions:
- Tap shooter tab → Switch to shooter's score entry
- Enter scores in input boxes
- Tap "Submit Round" → Save round scores
- Scroll to view previous rounds
- Tap "Complete Session" → Navigate to summary
- Tap "Abandon" → Confirm and return home

---

### 10. **SESSION SUMMARY SCREEN** (`session-summary.tsx`)
#### Primary Functions:
- ✅ Trophy animation on load
- ✅ Session recap:
  - Course name
  - Date and duration
  - Total targets
  - Total shots
- ✅ Shooter rankings:
  - Rank (1st, 2nd, 3rd)
  - Shooter name
  - Total score
  - Shot count
  - Average score
  - Shooter photos
- ✅ Action buttons:
  - Share session results
  - Add photo to shots
  - Home button
- ✅ Shot-by-shot details (expandable):
  - Target number
  - Shooter name
  - Score with color coding
  - Hold time
  - Stance used
  - Optional score card photo

#### Key Interactions:
- Tap "Share" → Share session results via native share
- Tap "Add Photo" on shots → Launch image picker
- Tap shot card → Expand/collapse details
- Tap "Home" button → Return to home screen
- View score color legend (if enabled in settings)

#### Special Features:
- Success haptic feedback on load
- Scale + fade animations
- Share message with formatted results
- Photo gallery for score cards

---

## 📐 COURSE & EQUIPMENT MANAGEMENT

### 11. **CREATE/EDIT COURSE SCREEN** (`create-course.tsx`)
#### Primary Functions:
- ✅ Course creation form:
  - Course name input (required)
  - Description input
  - Location input (optional)
- ✅ Target management:
  - Add target button (up to 30 targets)
  - Remove target button
  - Target distance adjustment (±5 yards)
  - Target number display
- ✅ Course preview:
  - Target count display
  - Target list with distances
- ✅ Save/Edit modes:
  - "Create" button (new course)
  - "Update" button (editing existing)
  - Cancel button

#### Validation:
- Course name required
- Minimum 1 target required
- Maximum 30 targets
- Distance range: 5-100 yards

#### Key Interactions:
- Enter course name → TextInput field
- Enter description → TextInput field
- Enter location → TextInput field
- Tap "+" button → Add new target (up to 30)
- Tap "-" buttons on targets → Decrease distance by 5
- Tap "+" buttons on targets → Increase distance by 5
- Tap trash icon → Delete target (keep ≥1)
- Tap "Create Course" → Save and return
- Tap "Cancel" → Return without saving

---

### 12. **EDIT EQUIPMENT SCREEN** (`edit-equipment.tsx`)
#### Primary Functions:
- ✅ Equipment profile form:
  - Profile name input (required)
  - Is default toggle
  - Bow type dropdown (Compound, Recurve, Longbow, Traditional)
  - Bow brand input
  - Bow model input
  - Draw weight input (lbs)
  - Draw length input (inches)
  - Actual arrow speed input (FPS)
  - Arrow brand input
  - Arrow model input
  - Arrow spine input
  - Arrow weight input (grains)
  - Arrow length input (inches)
- ✅ Real-time ballistics calculation:
  - Estimated arrow speed
  - Kinetic energy (ft-lbs)
  - Momentum (slug-fps)
- ✅ Missing critical data warning (if no draw weight/arrow weight)
- ✅ Save/Edit modes:
  - Create mode (all fields empty)
  - Edit mode (pre-populated fields)

#### Validation:
- Profile name required
- All numeric inputs validated
- Critical data warnings

#### Key Interactions:
- Enter profile name → TextInput field
- Toggle "Set as Default" → Update default status
- Select bow type from dropdown → Show 4 options
- Enter bow brand/model → TextInput fields
- Enter draw weight → Numeric input
- Enter draw length → Numeric input
- Enter actual speed → Numeric input (override calculated)
- Enter arrow details → TextInput fields
- Tap "Save Profile" → Save and return
- Tap "Cancel" → Return without saving

---

### 13. **STATIC-LINE SESSION SETUP** (`static-line-session.tsx`)
#### Primary Functions:
- ✅ Static-line configuration:
  - Session name input
  - Distance input (yards)
  - Total rounds selector
  - Shots per round selector
  - Vegas format toggle
- ✅ Shooter management (same as new-session):
  - Add/remove shooters
  - Edit names
  - Upload photos
  - Randomize order
- ✅ Equipment selection
- ✅ Vegas preset button:
  - Auto-set rounds to 10
  - Auto-set shots to 3
  - Auto-set name to "Vegas Shoot"
- ✅ Score format toggle (Vegas/Standard)

#### Key Interactions:
- Enter session name → TextInput field
- Adjust distance → Numeric input
- Adjust total rounds → Plus/minus buttons
- Adjust shots per round → Plus/minus buttons
- Tap "Vegas Preset" → Auto-configure settings
- Manage shooters (add/remove/edit)
- Select equipment
- Tap "Start Session" → Navigate to `/active-static-line`

---

## 🎨 ADDITIONAL FEATURES & MODALS

### Recurring Features Across All Screens:

#### Image Picking:
- ✅ Photo library access (if not web platform)
- ✅ Image cropping (1:1 aspect for avatars, 4:3 for score cards)
- ✅ Quality settings (0.5-0.8)
- ✅ URI storage in state

#### Alerts & Confirmations:
- ✅ Delete confirmations (courses, sessions, profiles)
- ✅ Validation error alerts
- ✅ Required field alerts
- ✅ Custom alert messages

#### Loading States:
- ✅ ActivityIndicator for async operations
- ✅ Conditional rendering while loading
- ✅ "..." placeholder text during load

#### Navigation:
- ✅ Router.push() for forward navigation
- ✅ Router.back() for modal dismissal
- ✅ Router.replace() for session mode switches
- ✅ Query parameters for passing data

#### Haptics:
- ✅ Success haptic on session completion
- ✅ Impact feedback on button press
- ✅ Notification feedback (for timers)

#### Audio Feedback:
- ✅ Timer start tone
- ✅ Timer completion tone
- ✅ Audio volume control
- ✅ Test tone button in settings

#### Animations:
- ✅ Score confirmation animation
- ✅ Session summary fade-in + scale
- ✅ Progress bar animations
- ✅ Chart bar height animations

---

## 🧪 QA TEST CHECKLIST

### Data Persistence:
- [ ] Settings persist after app restart
- [ ] Sessions saved to AsyncStorage
- [ ] Courses persist across sessions
- [ ] Equipment profiles remain after close
- [ ] Last used equipment remembered

### Navigation:
- [ ] All navigation transitions work smoothly
- [ ] Modal closes with back button
- [ ] Tab navigation functional
- [ ] Deep linking works (if implemented)

### Form Validation:
- [ ] Required fields blocked without input
- [ ] Numeric inputs reject invalid values
- [ ] Course name required before create
- [ ] Profile name required in equipment
- [ ] At least 1 shooter required

### Photo/Image Handling:
- [ ] Image picker opens on tap
- [ ] Cropping works as expected
- [ ] Photos save and display correctly
- [ ] Web platform gracefully handles image absence

### Scoring:
- [ ] Scores record correctly
- [ ] Hold times display properly
- [ ] Stance challenges generate
- [ ] Beast mode exercises appear
- [ ] Static-line Vegas scoring works
- [ ] Score colors display correctly

### Calculations:
- [ ] Session stats calculated accurately
- [ ] Average scores correct
- [ ] Course stats per-target
- [ ] Equipment ballistics (FPS, KE, momentum)
- [ ] Progress trend chart scaling

### Edge Cases:
- [ ] Empty session list handling
- [ ] Zero shots in session
- [ ] Single shooter sessions
- [ ] Multi-shooter comparison
- [ ] Sessions with no endTime
- [ ] Build-as-you-shoot courses
- [ ] Deleted course handling

---

**End of QA Test Functions**
