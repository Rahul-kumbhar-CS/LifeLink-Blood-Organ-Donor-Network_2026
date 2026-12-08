# LifeLink – Complete Website User Manual

**Platform Name:** LifeLink – Blood & Organ Donor Network  
**Tagline:** *Connecting Donors. Supporting Lives.*  
**Language Support:** English & Kannada (`ಕನ್ನಡ`)  

> **Important Medical & Legal Notice:**  
> LifeLink is a community connection and awareness platform. It is **not** a hospital, medical clinic, diagnostic laboratory, or licensed blood bank. LifeLink does **not** test blood, certify medical fitness, store blood units, or match/allocate organs. All blood compatibility checks, donor health screening, cross-matching, and blood transfusions must always be done by qualified medical staff at a licensed hospital or blood bank.

---

## Table of Contents

- [PART 1: Introduction](#part-1-introduction)
- [PART 2: Getting Started](#part-2-getting-started)
- [PART 3: For Blood Donors](#part-3-for-blood-donors)
- [PART 4: For Patients and Requesters](#part-4-for-patients-and-requesters)
- [PART 5: Organ Donation](#part-5-organ-donation)
- [PART 6: Emergency Features](#part-6-emergency-features)
- [PART 7: Hospital and Blood Bank Portal](#part-7-hospital-and-blood-bank-portal)
- [PART 8: Admin Guide (Administrator Instructions)](#part-8-admin-guide-administrator-instructions)
- [PART 9: Privacy and Security](#part-9-privacy-and-security)
- [PART 10: Troubleshooting and FAQs](#part-10-troubleshooting-and-faqs)
- [PART 11: Quick Start Guides](#part-11-quick-start-guides)
- [Glossary of Important Terms](#glossary-of-important-terms)
- [Short Summary of LifeLink Features](#short-summary-of-lifelink-features)
- [Student Demonstration Script for College Judges](#student-demonstration-script-for-college-judges)

---

## PART 1: Introduction

### 1. What is LifeLink?
**LifeLink – Blood & Organ Donor Network** is a web application built to help people find voluntary blood donors nearby, post and respond to emergency hospital blood requests, connect verified hospitals and blood banks, and learn the correct legal process for official organ donation in India.

### 2. Why was it developed?
During medical emergencies—especially in villages, Gram Panchayats, taluk centres, and smaller towns—families often struggle to find a matching blood donor quickly. Many people rely on unverified phone forwards on social media, where phone numbers are shared publicly without consent or donor availability is outdated. At the same time, rural and semi-urban residents often lack simple, clear information on who can donate blood and how official organ donation works under Indian law. LifeLink was created to make local coordination faster, safer, and respectful of everyone's privacy.

### 3. What problems does it solve?
- **Slow local donor discovery:** Allows filtering verified donors by blood group, state, district, village/taluk/city, and current availability, shown alongside an interactive map.
- **Privacy risks for donors:** Donors do **not** have to publish their mobile numbers online. Only a short display name (for example, `Rahul S.`) and general area appear in public searches.
- **Unwanted calls or spam:** Requesters send a structured contact request first. A donor's mobile number, **Call Now**, **Copy Number**, and **Open WhatsApp** buttons are unlocked **only** when the donor approves that specific request and enables sharing consent.
- **Outdated emergency posts:** Emergency blood requests automatically expire once their required date has passed, and requesters or admins can mark requests as **Fulfilled** or **Closed**.
- **Unverified donor or hospital listings:** New donor profiles and hospital registrations start in **`pending`** status and must be checked by an authorized administrator before appearing publicly.
- **Organ donation confusion:** Provides clear education, myths vs. facts, and direct links to the official Government of India **NOTTO** portal instead of unsafe informal pledges.

### 4. Who can use it?
1. **General Visitors, Patients & Family Members:** Browse verified blood donors, view active emergency requests, submit inquiries, and read blood/organ donation awareness guides.
2. **Volunteer Blood Donors:** Register a donor profile, control availability (pause/resume anytime), decide who gets their phone number or WhatsApp link, and respond to emergency blood requests.
3. **Hospital & Blood Bank Staff:** Register their hospital or licensed blood bank, update official institutional details, view regional emergency requests (once verified), and track donor pledges on hospital requests.
4. **Administrators & Super Administrators:** Verify and moderate donor profiles, manage emergency requests, view community inquiries and organ awareness records, and (for Super Administrators) verify hospitals.

### 5. How does LifeLink help connect donors and people in need?
LifeLink connects people safely in four clear steps:
1. **Volunteer Registration & Review:** A donor registers their blood group and location. An administrator reviews and approves the profile before it becomes searchable.
2. **Location-Based Search:** A patient's family searches **Find Blood** by blood group, district, and village/town, or posts an **Emergency** request with hospital details.
3. **Consent-Protected Contact Request:** When a signed-in requester finds a donor, they click **Request Contact** and explain the hospital need. The donor reviews the request in their **My Account Dashboard**.
4. **Direct Coordination:** Only after the donor clicks **Approve & Share Contact** (and has phone-sharing consent turned on) does the requester see the donor's number along with **Call Now**, **Copy Number**, and (if enabled) **Open WhatsApp**. Both sides then complete actual blood screening and donation at a licensed hospital or blood bank.

---

## PART 2: Getting Started

### 1. How to open the LifeLink website
1. Open any modern web browser (Google Chrome, Mozilla Firefox, Microsoft Edge, or Safari) on your mobile phone, tablet, or computer.
2. Enter the LifeLink website address (for example, `http://localhost:3000` when running locally, or your hosted LifeLink web link).
3. **What you see:** The **LifeLink** homepage loads with the header bar, language switcher (`English` / `ಕನ್ನಡ`), main introduction banner, and live community statistics.

> **Tip:** LifeLink uses hash-based page addresses (such as `/#/find-blood` or `/#/dashboard`). Always use the on-screen menu buttons or links to move smoothly between pages.

`[Screenshot Placeholder: LifeLink Homepage Header, Hero Banner, and Live Impact Statistics]`

---

### 2. How to navigate the homepage
Scrolling down the **Home** page shows these sections in order:
1. **Hero Section:** Introduces LifeLink with quick buttons for **Find a Blood Donor**, **Register as Donor**, and **Post Emergency Request**.
2. **Live Community Impact Stats:** Shows real counts pulled from the database: *Registered Donors*, *Available Right Now*, *Blood Requests Shared*, and *Successful Connections*.
3. **How LifeLink Works:** Four numbered steps explaining donor registration, admin approval, privacy-safe requests, and licensed blood bank verification.
4. **Blood Group Availability (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`):** Shows the number of approved donors in each blood group. Clicking any blood group card opens **Find Blood** pre-filtered for that group.
5. **Emergency Assistance & Hospital Portal Split Cards:** Shortcuts to **Emergency Blood Requests**, **Hospital Portal**, and **Register Hospital**.
6. **Official Organ Donation Awareness Spotlight:** Introduces organ donation education and links to **Organ Donation** and the official **NOTTO** website.
7. **Basic Blood Donor Eligibility & Rural Outreach:** Quick checklist of general donation requirements (age 18–65, general health, spacing between donations) plus Gram Panchayat outreach links (**Partner With LifeLink** and **Learn More**).
8. **Frequently Asked Questions (FAQ):** Expandable question-and-answer list at the bottom above the footer.

---

### 3. Understanding the Navigation Menu
At the top of every page, there are two bars:

#### Top Navigation Bar (White)
- **LifeLink Logo (Left):** Click anytime to return to the Home page.
- **Main Links (Center on desktop):**
  - **Home** — Landing overview and quick blood group cards.
  - **Find Blood** — Search approved blood donors and view the map.
  - **Become a Donor** — Register as a blood donor or edit your donor preferences.
  - **Organ Donation** — Educational guide, NOTTO links, and awareness interest form.
  - **Emergency** — View active hospital blood requests, post requests, or respond as a donor.
  - **Hospital Portal** — Verified partner hospital directory, hospital registration, and hospital staff dashboard.
  - **About Us** — Mission, rural accessibility focus, and medical scope.
  - **Contact** — Send general inquiries or Gram Panchayat partnership requests.
- **Account Button (Right):** Shows **Sign In** when logged out, or **Dashboard** (with a green user icon) when signed in.
- **Mobile Menu (`☰` Icon):** On phones and tablets, tap the menu button in the top-right corner to open the slide-down list of links, language buttons, and Sign In / Dashboard button.

#### Utility Bar (Dark Navy Bar Under Header)
- **Left:** Displays `LifeLink Network · Connecting Donors. Supporting Lives.`
- **Right — Language Switcher (`English` / `ಕನ್ನಡ`):** Click **English** or **ಕನ್ನಡ** to switch key menus, homepage sections, and headings between English and Kannada. *(Note: Inner form fields, dashboard tables, and admin tools remain in English.)*
- **Right — `Admin` Link (Administrators Only):** Appears **only** when you are signed in with an active administrator account. Regular users and donors will not see this link.

---

### 4. How to register an account
> **Important:** You must create a free LifeLink account before you can register as a blood donor, request a donor's contact details, post an emergency request, respond to a request, or register a hospital.

**User Instructions:**
1. Click **Sign In** in the top-right corner of the navigation bar.
2. On the **Sign In to LifeLink** box, click the **Register** tab.
3. Enter your **Full Name** (at least 2 characters).
4. Enter your **Email Address** (for example, `asha@example.com`).
5. Create a **Password** that is **at least 8 characters long**.
6. Click **Create Account**.
7. **What you see next (one of two outcomes):**
   - **If instant sign-in is enabled:** You see `"Account created and signed in successfully."` and are taken directly to **My Account Dashboard**.
   - **If email verification is enabled:** You see `"Account created! Please check your email inbox to confirm your address before signing in."` Open your email inbox, click the confirmation link, and then sign in on LifeLink.

`[Screenshot Placeholder: Sign In and Create LifeLink Account Tabs on Auth Page]`

---

### 5. How to log in
**User Instructions:**
1. Click **Sign In** in the top-right corner.
2. Make sure the **Sign In** tab is selected.
3. Enter your registered **Email Address** and **Password**.
4. Click **Sign In**.
5. **What you see:** A confirmation message (`"Signed in successfully."`) appears, and LifeLink opens **My Account Dashboard**.

#### Forgot your password?
1. On the **Sign In** screen, click **Forgot password?** at the bottom.
2. Enter your registered **Email Address**.
3. Click **Send Reset Link**.
4. **What you see:** `"Password reset instructions sent to your email address."` Check your email and follow the link to choose a new password.

---

### 6. How to access your dashboard
Once signed in, click **Dashboard** in the top-right corner of the navigation bar (or open the mobile menu and tap **Dashboard**).

**What you see inside My Account Dashboard:**
- Your email address and current role (`General User`, `Blood Donor`, or `Administrator`).
- Four quick summary cards: **Donor Profile**, **Pending Approvals**, **Ready to Call**, and **Active Blood Requests**.
- A left menu with four views:
  1. **Overview** (shows everything together)
  2. **Contact Inbox** (incoming requests from people needing blood + outgoing requests you sent)
  3. **My Blood Requests** (emergency requests you posted)
  4. **Profile & Donor Status** (edit your name, optional mobile, state, district, village/town, and view your donor verification status)

---

### 7. How to log out safely
1. Click **Dashboard** in the top-right corner.
2. Click the **Sign Out** button near the top-right of your dashboard header.
3. **What you see:** A green notification says `"Signed out safely."`, your personal dashboard closes, and you return to the **Home** page.

> **Warning:** If you are using a shared computer at a Gram Panchayat office, cyber cafe, hospital desk, or college lab, always click **Sign Out** before closing the browser.

---

## PART 3: For Blood Donors

### 1. How to register as a blood donor
1. Sign in to your LifeLink account (see Part 2, Section 4 & 5).
2. Click **Become a Donor** in the top navigation bar (or click **Register as a Donor** inside your Dashboard).
3. If you are not signed in yet, you will see a notice banner at the top (**Sign In Required to Register**) and the submit button will remain disabled until you sign in.

### 2. What details are needed
Prepare the following information before filling out the form:
- **Full Name** *(Required, min 2 characters)* — Used internally for admin verification; publicly shown in masked form (e.g., `Rahul S.`).
- **Age** *(Required, must be between **18 and 65** years)*
- **Gender** *(Optional: Prefer not to say, Male, Female, or Other)*
- **Blood Group** *(Required: `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, or `O-`)*
- **Indian Mobile Number** *(Required: 10 digits starting with `6`, `7`, `8`, or `9`; each mobile number can only belong to one donor profile)*
- **Email Address** *(Required, pre-filled from your account)*
- **Last Donation Date** *(Optional)*
- **Location:** **State**, **District**, and **Village / Gram Panchayat / City** *(Required)*

### 3. How to select blood group and location
1. Choose your **Blood Group** from the dropdown menu.
2. Scroll to **Village & District Location**.
3. Select your **State** (defaults to `Karnataka`; also supports `Maharashtra`, `Tamil Nadu`, `Kerala`, `Andhra Pradesh`, and `Telangana`).
4. Select your **District** from the updated district list.
5. Type your **Village / Gram Panchayat / City** (for example, `Maddur`).
6. *(Optional)* Click **Capture Approximate Area** if you want your browser to record approximate latitude/longitude coordinates. If you skip this or deny permission, LifeLink automatically uses your district's center coordinates instead.

### 4. Consent checkboxes & submitting the donor registration form
Before submitting, review the four checkboxes under **Availability & Privacy Consent**:
1. **Available to receive requests:** Checked by default. Uncheck only if you want to register now but stay paused.
2. **WhatsApp consent (Optional):** Check *"Allow WhatsApp contact link generation ONLY after I explicitly approve a specific contact request."*
3. **Phone sharing consent (Recommended if you want callers to reach you):** Check *"Allow sharing my phone number ONLY with requesters whose contact request I explicitly approve."*
4. **Mandatory Consent (Required):** You **must** check *"I voluntarily consent to storing my donor profile on LifeLink, understand my profile requires administrator verification before public listing, and confirm all final medical screening and blood donation will occur only at a licensed blood bank."*

Now click **Submit Donor Registration**.  
**What you see:** A success message (`"Donor registration submitted successfully. Your profile is pending administrator review."`) and a status card at the top showing **Donor Profile Active in System**.

`[Screenshot Placeholder: Blood Donor Registration Form with Location and Privacy Consent Checkboxes]`

> **Warning:** Double-check your **Full Name**, **Age**, **Gender**, **Blood Group**, and **Email Address** before submitting. Once registered, those five fields are locked and cannot be edited by the user on the form.

### 5. How admin approval works before you appear in search
- Immediately after registration, your **Verification Status** is **`pending`**.
- **Pending donors do NOT appear in public Find Blood searches.**
- An authorized LifeLink administrator reviews your profile in the Admin Operations Console and changes your status to **`approved`**.
- Once **`approved`** (and your availability is set to **Available**), your masked donor card (`display_name`, blood group, village/district, and availability) appears in **Find Blood**.

### 6. How to manage your profile and availability
At any time after registering:
1. Sign in and click **Become a Donor** in the navigation bar (or click **Update Donor Settings** inside your **Dashboard**).
2. At the top of the page, you see your current **Verification Status** (`pending`, `approved`, `rejected`, or `suspended`) and **Availability** (`Available for Requests` or `Paused / Unavailable`).
3. **Quick Pause / Resume:** Click **Deactivate Availability** to temporarily hide yourself from `"Available Now"` searches (for example, after donating blood or while traveling). Click **Reactivate Availability** when ready again.
4. **Edit Allowed Details:** You can update your **Indian Mobile Number**, **Last Donation Date**, **State**, **District**, **Village / Gram Panchayat / City**, and privacy consent checkboxes, then click **Update Donor Profile**.

### 7. How to enable or disable phone-sharing and WhatsApp consent
1. Open **Become a Donor** while signed in.
2. Scroll down to **Availability & Privacy Consent**.
3. Check or uncheck:
   - **Allow sharing my phone number ONLY with requesters whose contact request I explicitly approve.**
   - **Allow WhatsApp contact link generation ONLY after I explicitly approve a specific contact request.**
4. Click **Update Donor Profile**.
5. **What happens:**
   - Turning **off** phone sharing immediately hides your number, **Call Now**, **Copy Number**, and **Open WhatsApp** from all requesters—even on requests you previously approved.
   - Turning **off** WhatsApp consent hides only the **Open WhatsApp** button while keeping calling/copying active (if phone sharing is on).

### 8. How to receive and respond to contact requests
1. Sign in and open **Dashboard**.
2. Look at the **Incoming Donor Contact Requests** section (or select **Contact Inbox** from the left sidebar).
3. If your donor profile has phone sharing turned off, you will see an amber reminder box with a direct **Donor Settings** link so you can turn it on if you wish.
4. For each incoming request, you see:
   - The requester's **Name**
   - The requester's **10-digit Mobile Number**
   - Their **Message** (such as hospital name and urgency)
   - Current **Status** (`pending`, `approved`, or `declined`)

`[Screenshot Placeholder: Donor Dashboard – Incoming Donor Contact Requests with Approve, Decline, and Revoke Access Buttons]`

### 9. How to approve, decline, or revoke contact access
- **To share your contact with a specific requester:** Click **Approve & Share Contact** on their `pending` card.
  - *What you see:* `"Contact request approved. The requester can now call, copy, or message your consented number."` (Or a reminder if your Donor Settings phone-sharing checkbox is still unchecked.)
- **To decline a request:** Click **Decline**.
  - *What you see:* `"Contact request declined. Your phone number remains private."`
- **To stop sharing with someone you already approved:** On any `approved` card in **Incoming Donor Contact Requests**, click **Revoke Access**.
  - *What happens:* The request immediately changes to `declined`, and the requester's **Call Now**, **Copy Number**, and **Open WhatsApp** buttons disappear from their screen right away.

---

## PART 4: For Patients and Requesters

### 1. How to find a blood donor
1. Click **Find Blood** in the top navigation bar (or click **Find a Blood Donor** / any blood group box on the Home page).
2. Read the **Preliminary Search Filter Notice** at the top reminding you that final compatibility and screening must always happen at a licensed blood bank.

### 2. How to select blood group
1. In the filter panel, click the **Blood Group** dropdown.
2. Choose the required blood group (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`), or leave it as **All Blood Groups** to see every approved donor in the area.

### 3. How to search by location and availability
1. **State:** Select your State (defaults to `Karnataka`, or choose `All States`).
2. **District:** Select a District from the dropdown, or keep **All Districts**.
3. **Village / Taluk / City:** Optionally type a town, village, or taluk name (for example, `Maddur`).
4. **Availability:** Choose **Available Now** (recommended for urgent needs) or **All Approved Donors** (includes donors who paused availability).
5. Click **Search**.
6. **What you see:**
   - On the left (desktop): An interactive **OpenStreetMap** showing donor area pins.
   - On the right: A count of matching approved donors (up to 60 results) and donor cards.
   - If **no matching donors are found**, LifeLink shows **Recommended Next Steps** with a direct link to the Government of India **e-RaktKosh Portal** (`https://eraktkosh.mohfw.gov.in/`), plus **Clear Filters** and **Post Emergency Blood Request** buttons.

`[Screenshot Placeholder: Find a Blood Donor Filter Bar, Interactive Map, and Approved Donor Cards]`

### 4. How to view approved donors (and report suspicious accounts)
Each donor card shows:
- **Blood Group** badge (e.g., `O+`)
- **Privacy Display Name** (e.g., `Rahul S.`)
- **Location** (`Village/City, District, State`)
- **Availability** (`Available` or `Temporarily Unavailable`)
- **WhatsApp Note** (`WhatsApp enabled on approval`, if the donor opted in)

> **Privacy Check:** You will **never** see a donor's phone number or email address on the public **Find Blood** page.

If a donor card appears fake or suspicious:
1. Click the small **Flag** icon next to **Request Contact** (requires being signed in).
2. Enter a clear reason (at least 5 characters) and click **Submit Report**.
3. An administrator can then review the flagged profile in the Admin Console.

### 5. How to send a contact request
1. On the chosen donor card, click **Request Contact**.
2. A popup titled **Request Contact · [Donor Name]** opens with three fields:
   - **Your Name**
   - **Your 10-Digit Mobile Number** *(must start with `6`, `7`, `8`, or `9`)*
   - **Hospital & Support Details** *(write the hospital name, district, and urgency—min 5 characters)*
3. Click **Send Request**.
4. *(If you are not signed in yet, LifeLink displays `"Please sign in first to send a privacy-protected contact request."` and opens the Sign In page.)*
5. **What you see after submitting:** A confirmation message (`"Contact request sent to [Donor Name]. Their phone number remains private unless they approve your request."`) and the popup closes.

### 6. How to check request status in your dashboard
1. Sign in and click **Dashboard** in the top-right corner.
2. Scroll to **Sent Donor Contact Requests** (or click **Contact Inbox** in the left sidebar).
3. Each card shows the donor's display name, blood group, location, and current status:
   - **`pending`** (amber) — Waiting for the donor to review your message.
   - **`approved`** (green) — The donor approved your request.
   - **`declined`** (red) — The donor declined or revoked access.

> **Tip:** LifeLink does not send automatic SMS or email alerts when a donor approves your request. Refresh or check **Sent Donor Contact Requests** in your Dashboard to see updates.

### 7. How to use Call Now, Copy Number, and Open WhatsApp when approved
When a donor approves your request and all privacy checks pass, your card under **Sent Donor Contact Requests** expands to show:
- **`Consented Mobile: +91 XXXXXXXXXX`**
- **Call Now** (green button) — Tapping this on a mobile phone (or a device with calling software) opens your phone dialer pre-filled with `+91` and the donor's number.
- **Copy Number** (white button) — Copies `+91XXXXXXXXXX` to your clipboard and briefly changes to **Copied** so you can paste it into any dialer or messaging app.
- **Open WhatsApp** (light green button, shown only if the donor also allowed WhatsApp) — Opens `https://wa.me/91XXXXXXXXXX` in a new tab or WhatsApp app to message the donor directly.

`[Screenshot Placeholder: Sent Donor Contact Requests Card Showing Consented Mobile, Call Now, Copy Number, and Open WhatsApp Buttons]`

### 8. What happens if the donor declines or revokes access
- If the donor clicks **Decline** or later clicks **Revoke Access** on an approved request:
  - The request status immediately changes to **`declined`**.
  - The donor's mobile number, **Call Now**, **Copy Number**, and **Open WhatsApp** buttons are completely hidden.
  - Instead, you see: *"Contact permission was declined or withdrawn by the donor. Their mobile number remains private."*

### 9. Strict consent and privacy conditions for contact details
LifeLink unlocks a donor's phone number on **Sent Donor Contact Requests** **only when ALL of these conditions are true at the same time**:
1. The donor explicitly clicked **Approve & Share Contact** on **your specific request** (`donor_approved = true` and `status = 'approved'`).
2. The donor currently has **phone-sharing consent** (`Allow sharing my phone number ONLY with requesters whose contact request I explicitly approve`) enabled in their Donor Settings.
3. The donor profile contains a valid 10-digit Indian mobile number.
4. For **Open WhatsApp** specifically, the donor must **also** have **WhatsApp consent** enabled in their Donor Settings.

If any condition is missing, LifeLink hides the phone number and explains exactly why (pending approval, declined/revoked, missing phone-sharing consent, or unavailable number).

---

## PART 5: Organ Donation

### 1. What the Organ Donation section provides
Click **Organ Donation** in the top navigation bar (or click **Learn About Organ Donation** on the Home page). This page is **strictly educational and awareness-focused**. It currently offers:
- **What is Organ Donation & Why It Matters:** Explains how deceased donation can save lives and lists **Organs That Can Be Donated** (*Kidneys, Liver, Heart, Lungs, Pancreas, Intestines*) and **Tissues That Can Be Donated** (*Corneas (Eyes), Skin, Bone & Tendons, Heart Valves, Blood Vessels*).
- **Living vs. Deceased Donation:** Simple comparison explaining living near-relative donation vs. ICU brain-stem/cardiac death donation under Indian law (**THOTA**).
- **3-Step Official Registration Guide:** How to discuss with family, complete Form 7 on **NOTTO**, and keep an official NOTTO Donor Card.
- **Common Myths & Verified Facts:** Four clear myth-vs-fact cards addressing funeral dignity, age/rural eligibility, illegality of organ trading, and medical care priorities.
- **Direct Official NOTTO Links:** Buttons linking to the Government of India National Organ & Tissue Transplant Organisation (`https://notto.mohfw.gov.in/`).
- **Record Voluntary Organ Donation Awareness Interest Form:** An optional community awareness form (`Full Name`, `Age 18–100`, `10-digit Mobile Number`, `Email Address`, `State`, `District`, selectable organs/tissues of interest, optional `Village / Gram Panchayat` and `Notes`, plus a mandatory awareness consent checkbox). Submitting saves your awareness interest so community teams or administrators know who wants NOTTO guidance, and shows an **Open Official NOTTO Website** button.

`[Screenshot Placeholder: Organ Donation Awareness Page with NOTTO Official Link and Voluntary Awareness Interest Form]`

### 2. Important Limitations — What LifeLink Does NOT Do for Organ Donation
> **Warning (Legal & Medical Scope):**
> - LifeLink **does NOT** match organ donors to patients or waiting-list recipients.
> - LifeLink **does NOT** allocate organs, check transplant compatibility, or arrange organ surgeries.
> - Submitting the **Voluntary Organ Donation Awareness Interest** form on LifeLink **is NOT** a legal organ donor card or official government pledge.
> - All official organ pledges and transplant allocations in India happen strictly through **NOTTO (`https://notto.mohfw.gov.in/`)**, **SOTTO**, and authorized hospitals under the **Transplantation of Human Organs and Tissues Act (THOTA)**.

---

## PART 6: Emergency Features

Click **Emergency** in the top navigation bar to open **Emergency Blood Requests**. There are two tabs at the top right: **Active & Recent Requests** and **Post Blood Request**.

### 1. Viewing active and recent emergency blood requests
1. Open the **Active & Recent Requests** tab (default view).
2. Use **Filter Requests** on the left to filter by:
   - **Status:** `Active` (default), `Fulfilled`, `Expired`, or `All Visible`.
   - **Blood Group:** `All` or a specific blood group (`A+` through `O-`).
3. An **OpenStreetMap** below the filters shows pins for active blood requests.
4. On the right, each request card displays:
   - Required blood group and number of units
   - Hospital name, area, and district
   - **Needed by** date, **Priority** (`critical`, `urgent`, or `normal`), and **Status** (`active`, `fulfilled`, `expired`, or `closed`)
   - Number of volunteer donor responses so far
5. **Privacy rule for visitors:**
   - If you are **not signed in**, patient names appear as `Protected Patient`, contact person appears as `Verified Coordinator`, and contact number shows `Sign in to view`.
   - Once **signed in**, you can view the patient name, contact person name, and contact mobile number to coordinate help.
6. **Automatic Expiration:** Requests whose **Required Date** is before today's date are automatically updated to **`expired`**.

### 2. Posting a blood request
> **Note:** You must be signed in to post a blood request so you can manage and close it later.

**User Instructions:**
1. On the **Emergency Blood Requests** page, click **Post Blood Request**.
2. Fill in the form fields:
   - **Patient Name** *(Required, min 2 chars)*
   - **Required Blood Group** *(Required)*
   - **Units Requested** *(Required, `1` to `20`)*
   - **Hospital Name** *(Required)*
   - **Hospital Area / Location** *(Required, e.g., Town / Road / Locality)*
   - **Emergency Priority** (`Critical (Immediate)`, `Urgent (Within 24 Hours)`, or `Scheduled / Planned`)
   - **State**, **District**, and optional **Village / Town**
   - **Required Date** *(Required, today or a future date)*
   - **Contact Person Name** *(Required)*
   - **Contact Mobile (10 digits)** *(Required, Indian mobile starting with `6–9`)*
   - **Additional Information** *(Optional: ward or blood bank desk instructions)*
3. Click **Publish Emergency Request**.
4. **What you see:** `"Emergency blood request posted successfully."` If there are matching approved and consented donors in that district, LifeLink also displays how many consented matching donors were found (for example, `"2 consented matching donor(s) found in Mandya."`). You return to the **Active & Recent Requests** list.

`[Screenshot Placeholder: Post Blood Request Form and Active Emergency Request Cards]`

### 3. Responding as a donor
To respond to someone else's `active` emergency blood request:
1. Make sure you are signed in **and** have a registered blood donor profile that has already been **approved** by an administrator. *(If you are not registered as a donor, or your donor profile is still `pending`, the server will stop your response and ask you to complete/await donor verification first.)*
2. On an `active` request card (that you did not create), click **Respond as Donor**.
3. In the **Respond to Emergency Request** popup:
   - Optionally type a **Note for Patient Coordinator** (for example, when you can reach the hospital blood bank).
   - Check the **mandatory consent box** agreeing to share your response with the request coordinator and confirming that final screening happens at a licensed blood bank.
4. Click **Confirm Response**.
5. **What you see:** `"Your voluntary response has been recorded. Please coordinate final screening at a licensed blood bank."` The button on that card changes to **Responded**, and the response counter increases by 1. *(You can respond only once per blood request.)*

### 4. Marking a request as fulfilled or closed
Once the blood requirement has been met or is no longer needed:
1. As the request creator (while signed in), find your active request on the **Emergency** page **or** in **Dashboard → My Blood Requests**.
2. Click **Mark Fulfilled** if the patient received the blood, or **Close Request** (labeled **Close** in Dashboard) to stop further responses.
3. **What you see:** `"Request marked as fulfilled."` (or `closed`), and the action buttons disappear.

---

## PART 7: Hospital and Blood Bank Portal

### 1. How to access the Hospital Portal
Click **Hospital Portal** in the top navigation bar (or click **Hospital Portal** on the Home page).

**What visitors and general users see:**
- An introduction banner with two actions: **Register Your Hospital** and **Hospital Staff Sign In** (or **Check Staff Dashboard** if you are already signed in).
- **Verification & Access Standards** summary explaining why hospital approval is mandatory.
- **Verified Partner Hospitals:** A public directory showing **only** hospitals and blood banks whose registration has been **approved** by a LifeLink Super Administrator.

### 2. How to register a hospital or sign in as hospital staff
#### To register a new hospital or blood bank:
1. Sign in to your LifeLink user account (each account can be linked to one registered hospital).
2. Click **Hospital Portal → Register Your Hospital** (or **Register Hospital** on the Home page).
3. Fill out all three sections:
   - **01. Institution Details:**
     - **Hospital Name** *(min 2 chars)*
     - **Hospital Registration / License Number** *(unique across LifeLink, min 3 chars)*
     - **Hospital Type** (`Government Hospital`, `Private Hospital`, `Trust / NGO Charitable Hospital`, `Licensed Blood Bank / Component Centre`, `Medical College Hospital`, or `Primary / Community Health Centre (PHC / CHC)`)
   - **02. Location & Address:**
     - **Street Address** *(min 5 chars)*, **City / Town**, **State**, **District**, and **PIN Code** *(6 digits, cannot start with `0`)*
   - **03. Official Contact & Authorized Representative:**
     - **Official Email**, **Contact Number** *(10-digit Indian mobile starting with `6–9`, OR STD landline starting with `0` like `08232220100`)*, **Authorized Representative Name**, and **Representative Designation**.
4. Click **Submit Hospital Registration**.
5. **What you see:** A confirmation screen showing your hospital has been registered with status **`pending`** and a button to **Open Hospital Dashboard**. Your signed-in account is automatically assigned as the primary `hospital_admin` for that hospital.

#### To sign in as existing hospital staff:
1. Open **Hospital Portal** and click **Hospital Staff Sign In**.
2. Sign in with the email and password linked to your hospital staff record.
3. Return to **Hospital Portal** — LifeLink automatically opens your **Hospital Portal / Staff Dashboard** instead of the public landing view.

`[Screenshot Placeholder: Hospital Portal Staff Dashboard Showing Verification Status Banner and Left Sidebar Tabs]`

### 3. What sections exist inside the Hospital Staff Dashboard
Inside the Hospital Staff Dashboard, a left sidebar provides five sections:
1. **Hospital Profile & Status:**
   - Displays your institution's legal name, registration/license number, hospital type, verification status, full address, contact info, representative, and your staff role.
   - Click **Update Contact Details** to edit your address, city, district, state, PIN code, official email, contact number, or representative name/designation, then click **Save Hospital Profile**. *(Hospital Name, Registration/License Number, and Verification Status cannot be edited by hospital staff.)*
   - Shows three quick summary cards: **Verification Gate**, **Active Regional Requests**, and **Inventory Module**.
2. **Blood Inventory Summary:**
   - Displays slots for all 8 ABO/Rh blood groups (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`).
   - **Important Current Feature Status:** Live unit-level blood stock editing and stock broadcasting are **not yet live (Phase 2)** in the current version of LifeLink.
     - While your hospital is **`pending`**, **`rejected`**, or **`suspended`**, this tab shows **`Locked Until Verified`** and **`Verification Required`**.
     - Once **`approved`**, the status card updates to **`Ready (Phase 2)`** and this tab displays **`Read-Only Preview`** / **`Pending Stock Setup`** with a notice that live unit-level inventory updates will be enabled in the next module release.
3. **Emergency Requests:**
   - Lists up to 20 active and fulfilled community blood requests, placing requests from your hospital's **district** first. Click **Open Full Requests Board** to jump to the main Emergency page.
   - **Verification Lock:** While a hospital is `pending`, `rejected`, or `suspended`, this list stays empty so unverified accounts never receive private patient names.
4. **Hospital Responses:**
   - Shows volunteer donor pledges submitted to emergency blood requests created by your hospital account.
5. **Notifications:**
   - Shows color-coded alerts for your hospital's verification status (`pending`, `approved`, or restricted) plus the count of active emergency blood requests in your district.

### 4. How hospital verification works
- Every newly registered hospital begins in **`pending`** status (`can_publish_inventory = false`).
- **While unverified (`pending`, `rejected`, or `suspended`):**
  - The hospital does **not** appear in the public **Verified Partner Hospitals** directory.
  - The hospital sees **`Inventory Locked`** and does **not** see community emergency patient details.
- **Once approved by a Super Administrator (`approved`):**
  - The hospital immediately appears in the public **Verified Partner Hospitals** directory.
  - Regional **Emergency Requests** unlock inside the hospital dashboard.
  - The inventory module moves from `Locked` to `Ready (Phase 2)`.

---

## PART 8: Admin Guide (Administrator Instructions)

> **Audience Note:** This section is **only for authorized LifeLink Administrators and Super Administrators**. Regular users, blood donors, and hospital staff do not have access to the Administrator Operations Console.

### 1. Who can access the Admin Console
- Only accounts that have an active record (`is_active = true`) in the Supabase `admin_roles` table can access `/#/admin`.
- When an administrator signs in:
  - **`Admin`** appears in the dark navy utility bar below the header (and inside the mobile drawer).
  - **`Open Admin Dashboard`** appears at the top right of **My Account Dashboard**.
- If a regular user tries to visit `/#/admin`, they see **Administrator Access Required** and a button to return to their own dashboard.
- **Role Levels:**
  - `super_admin`: Full admin console access, **including** the **Hospital Verification** tab.
  - `panchayat_admin` / `moderator`: Can manage donors, emergency requests, and view inquiries/organ awareness, but **cannot** approve or reject hospitals.

### 2. Initial Super Admin Bootstrap (First-Time Setup)
If no active administrator exists yet in `admin_roles` (count is `0`), LifeLink allows a secure **one-time** initial setup:
1. **Server Prerequisites (must be configured by the system deployer):**
   - `SUPABASE_SERVICE_ROLE_KEY` must be set on the server (`server.ts`, never in frontend code).
   - `ADMIN_BOOTSTRAP_EMAIL` must be set on the server to the exact authorized admin email address.
   - The SQL migration `supabase/migrations/003_atomic_admin_bootstrap.sql` (creating `claim_initial_super_admin`) must be executed in Supabase.
2. **Claiming Access:**
   - Sign up and sign in using the **exact email** configured in `ADMIN_BOOTSTRAP_EMAIL`.
   - Open **My Account Dashboard**. You will see a dark navy banner: **Initial Administrator Setup Available**.
   - Click **Claim Initial Admin Access**.
3. **How security works behind the scenes:**
   - The backend checks `ADMIN_BOOTSTRAP_EMAIL` against your verified login token email. If `ADMIN_BOOTSTRAP_EMAIL` is missing/blank or your email does not match, the request is rejected (`503` or `403`).
   - The server calls the atomic PostgreSQL function `claim_initial_super_admin`, which uses a transaction-level advisory lock (`pg_advisory_xact_lock`) so two users can never claim first-admin access at the same time.
   - Once one active administrator exists, the bootstrap banner disappears permanently.

### 3. Overview of Admin KPI Stats
At the top of the **Administrator Operations Console**, six live summary cards appear:
1. **Total Donors** — All registered donor profiles.
2. **Active Approved** — Donors who are `approved` AND currently `is_available = true`.
3. **Pending Review** — Donors waiting for administrator approval.
4. **Total Requests** — Total blood requests ever created.
5. **Active Requests** — Open emergency requests with status `active`.
6. **Fulfilled Requests** — Completed requests marked `fulfilled`.

### 4. Viewing, approving, or suspending blood donors (`Donor Verification & Moderation` tab)
1. Click the **Donor Verification & Moderation** tab (selected by default).
2. Filter the donor table (10 donors per page):
   - **Search box:** Search by donor name, district, village, or blood group.
   - **Status dropdown:** Filter by `All Verification States`, `Pending Review`, `Approved`, `Rejected`, or `Suspended`.
   - **Reported Only checkbox:** Shows only donor profiles flagged by community users, displaying their `report_reason`.
3. Take action on a donor row:
   - **Approve:** Click the green **Approve** button (shown for donors who are not yet `approved`). This sets `verification_status` to `approved`, clears any `is_reported` flag/reason, and makes the donor visible in public **Find Blood** searches (if available).
   - **Suspend:** Click the **Suspend** button (shown for donors who are not `suspended`). This immediately removes the donor from public **Find Blood** searches and prevents them from responding to emergency requests.
   - *Note:* While `rejected` is supported in the database and status filter dropdown, the current Admin Console table provides **Approve** and **Suspend** action buttons.

`[Screenshot Placeholder: Administrator Operations Console – KPI Strip and Donor Verification Table]`

### 5. Super Admin Hospital Verification (`Hospital Verification` tab)
> **Super Administrator Only:** Accounts without `role_level = 'super_admin'` see a `"Super Administrator Required"` notice on this tab.

1. Click the **Hospital Verification** tab.
2. Search by hospital name, license number, city, or district, or filter by `Pending Review`, `Approved`, `Rejected`, or `Suspended`.
3. Review each institution's license number (`registration_number`), type, location, official email, contact number, and authorized representative.
4. Click a Super Admin action:
   - **Approve** — Marks the hospital `approved`, enables `can_publish_inventory = true`, records `verified_by` and `verified_at`, and publishes the hospital to the public **Verified Partner Hospitals** directory.
   - **Reject** — Marks the hospital `rejected` with a verification note requiring license/detail review and keeps inventory locked.
   - **Suspend** (shown on approved hospitals) — Suspends the hospital and disables inventory publishing and public directory listing.

### 6. Managing emergency blood requests (`Emergency Requests` tab)
1. Click the **Emergency Requests** tab.
2. Search by patient name, hospital name, or district, or filter by `Active`, `Fulfilled`, `Closed`, or `Expired`.
3. For any `active` request, click **Fulfilled** or **Close** to update its status immediately.

### 7. Viewing inquiries and organ awareness records (`Inquiries & Organ Awareness` tab)
1. Click the **Inquiries & Organ Awareness** tab.
2. On the left (**Contact Us Submissions**): Review the 50 most recent general inquiries sent via the **Contact Us** page (requester name, subject, email, and message).
3. On the right (**Organ Awareness Interest Records**): Review the 50 most recent voluntary organ awareness submissions (name, age, district/state, and selected organs/tissues of interest).
4. **Important Distinction:** Private donor-to-requester `donor_contact` requests are **not** shown in the Admin Console—only the individual donor and requester see those inside their personal **My Account Dashboard → Contact Inbox** to protect user privacy.

### 8. Security & Permissions Summary for Admins
- Every admin API route checks both a valid Supabase JWT (`requireAuth`) and an active row in `admin_roles` (`requireAdmin` or `requireSuperAdmin`).
- The Supabase `SUPABASE_SERVICE_ROLE_KEY` stays strictly inside `server.ts` and is never sent to browser code.
- PostgreSQL Row Level Security (RLS) and database triggers (`protect_profile_privileged_cols`, `protect_donor_verification_col`, `protect_hospital_verification_cols`) block regular users from promoting themselves to admin or changing their own verification status directly.

---

## PART 9: Privacy and Security

1. **How phone numbers are protected:**
   - Donor mobile numbers and email addresses are **never** returned in public **Find Blood** API responses or database RPCs (`search_public_donors`).
   - Public cards show only a shortened display name (for example, `Rahul S.`), blood group, village/district/state, and availability.
   - On the **Emergency** page, signed-out visitors cannot see patient names or coordinator phone numbers.
2. **How donor consent works:**
   - Every donor must confirm mandatory `data_consent` at registration.
   - Phone sharing (`phone_share_consent`) and WhatsApp link generation (`whatsapp_consent`) are separate opt-in toggles that donors control independently.
   - Responding to an emergency blood request also requires checking a per-request contact consent box.
3. **How approval and revocation work:**
   - Even if a donor enables general `phone_share_consent`, no requester can see their phone number until the donor clicks **Approve & Share Contact** on that specific request.
   - If the donor clicks **Revoke Access** (or turns off `phone_share_consent` in **Become a Donor**), access stops immediately and the requester can no longer view, call, copy, or WhatsApp the number through LifeLink.
4. **Password safety and session security:**
   - Use a strong password of at least 8 characters that you do not share with others.
   - Never share your administrator login credentials.
   - Always click **Sign Out** in **Dashboard** when finished on a shared computer or public phone.
5. **Responsible use of donor data:**
   - Requesters should use revealed donor phone numbers strictly for genuine emergency blood coordination at a hospital or blood bank. Never copy, resell, or share donor phone numbers on social media groups. Suspicious accounts can be reported using the **Flag** button on **Find Blood**.
6. **Important medical and safety limitations:**
   - LifeLink is a coordination and awareness tool only.
   - Always verify blood stock, donor hemoglobin/health screening, infectious disease testing, and blood cross-matching directly with a **licensed hospital or blood bank** (or check the Government of India **e-RaktKosh** portal at `https://eraktkosh.mohfw.gov.in/`).

---

## PART 10: Troubleshooting and FAQs

### 1. Account registration is not working
- **Check password length:** Passwords must be **at least 8 characters** long.
- **Check email confirmation:** If Supabase email confirmation is turned on, you must open your inbox and click the confirmation link before signing in.
- **Server configuration notice:** If you see `"Supabase credentials are not configured yet on this server"`, the site owner needs to add `SUPABASE_URL` and `SUPABASE_ANON_KEY` in environment settings.

### 2. Login problems
- **Wrong email or password:** Re-check spelling and caps lock. Use **Forgot password?** on the Sign In page to receive a password reset link by email.
- **Unconfirmed account:** Search your email (including Spam/Junk folders) for the Supabase confirmation email from when you registered.

### 3. A registered donor does not appear in Find Blood search
- **Still pending approval:** Newly registered donors start as **`pending`**. Only **`approved`** donors appear in **Find Blood**. Ask an administrator to approve the donor in **Admin → Donor Verification & Moderation**.
- **Availability is paused:** By default, **Find Blood** filters by **Available Now**. If the donor paused availability, change the filter to **All Approved Donors** or ask the donor to click **Reactivate Availability** on **Become a Donor**.
- **Filter mismatch:** Check that **State** (defaults to `Karnataka`), **District**, **Blood Group**, and **Village / Taluk / City** match the donor's registered location. Click **Clear Filters** to broaden the search.

### 4. Contact request is not submitting
- **Not signed in:** You must be signed in before clicking **Send Request**.
- **Invalid mobile number:** Your contact number must be a valid **10-digit Indian mobile number starting with `6`, `7`, `8`, or `9`** (no spaces or country code needed in the box).
- **Message too short:** Enter at least **5 characters** in **Hospital & Support Details**.

### 5. Donor contact details are not visible even after donor approval
Check the message displayed on your card in **Dashboard → Sent Donor Contact Requests**:
- If it says **"Contact permission is incomplete: the donor has not granted (or has withdrawn) mobile number sharing consent"**, the donor approved your request, **but** still has *"Allow sharing my phone number ONLY with requesters whose contact request I explicitly approve"* unchecked in their **Become a Donor** settings. Once the donor turns that on and clicks **Update Donor Profile**, refresh your Dashboard.
- If it says **"declined or withdrawn"**, the donor clicked **Decline** or **Revoke Access**.
- Remember: **Open WhatsApp** only appears if the donor **also** enabled `whatsapp_consent`.

### 6. "Call Now" button does not open a phone dialer
- On a smartphone, tapping **Call Now** opens the phone app via a `tel:+91...` link.
- On a desktop computer or laptop without a calling app linked, clicking **Call Now** may ask which app to use or do nothing. Use **Copy Number** instead and dial the displayed `+91` number manually on your phone.

### 7. "Open WhatsApp" button is missing or does not open
- **Button is missing:** Either the donor has not enabled **WhatsApp consent** in their Donor Settings, or phone sharing / request approval is not active yet.
- **Button does not open WhatsApp:** Ensure WhatsApp or WhatsApp Web is installed/allowed on your device, or use **Copy Number** and add the `+91` contact manually in WhatsApp.

### 8. Dashboard is not loading or shows a database setup warning
- **Session expired:** Sign out and sign back in to refresh your login token.
- **Database permissions / Service Role warning:** If an amber banner mentions missing table permissions or misconfigured `SUPABASE_SERVICE_ROLE_KEY`, an administrator/developer must run the SQL migrations (`001_lifelink_schema.sql`, `002_hospital_portal.sql`, `003_atomic_admin_bootstrap.sql`) in the Supabase SQL Editor and verify the server environment secrets.

### 9. Hospital Portal access problems
- **Seeing the public landing page instead of Staff Dashboard:** Make sure you are signed in with the **exact account** that submitted the hospital registration (or was added to `hospital_staff`). Click **Check Staff Dashboard** if you just signed in.
- **"A hospital with this registration/license number is already registered" (`23505`):** Each license number can only be registered once.
- **"Your account is already linked to a registered hospital" (`409`):** One user account can only create/link one hospital in this workflow.
- **Emergency Requests or Inventory locked:** Your hospital is still `pending` (or `rejected`/`suspended`). Ask a **Super Administrator** to approve your hospital under **Admin → Hospital Verification**. *(Note: Even after approval, live blood stock editing is a Phase 2 preview and remains read-only.)*

### When to contact an administrator
Contact the platform team via the **Contact** page (or reach your local coordinator directly) if:
- Your donor registration or hospital registration has been `pending` for a long time.
- You accidentally entered the wrong **Blood Group**, **Age**, or **Full Name** during donor registration (since those fields lock after submission).
- You need to report abuse, fake profiles, or technical/database setup errors.

---

## PART 11: Quick Start Guides

### Quick Start 1: New Blood Donor
1. Click **Sign In → Register**, enter your name, email, and an 8+ character password, and sign in.
2. Click **Become a Donor** in the top menu.
3. Fill in your age (18–65), blood group, 10-digit Indian mobile, state, district, and village/town.
4. Check **phone-sharing consent**, **WhatsApp consent** (optional), and the **Mandatory Consent** box, then click **Submit Donor Registration**.
5. Wait for an administrator to **Approve** your profile.
6. Check **Dashboard → Incoming Donor Contact Requests** whenever needed to **Approve & Share Contact**, **Decline**, or **Revoke Access**.

### Quick Start 2: Patient or Family Searching for Blood
1. Click **Find Blood** in the top menu.
2. Pick the needed **Blood Group**, **State**, **District**, and optional **Village / Taluk / City**, then click **Search**.
3. Check the map and list of approved donors.
4. If no local donor matches, click **e-RaktKosh Portal** or **Post Emergency Blood Request** to alert the wider district community.

### Quick Start 3: Requester Contacting a Donor
1. Sign in to your LifeLink account (`Sign In` in top-right).
2. On **Find Blood**, click **Request Contact** on a matching donor card.
3. Enter your name, 10-digit mobile number, and hospital details, then click **Send Request**.
4. Open **Dashboard → Sent Donor Contact Requests** to check for approval.
5. Once **approved** (and consented), use **Call Now**, **Copy Number**, or **Open WhatsApp** to coordinate with the donor and meet at a licensed blood bank.

### Quick Start 4: Hospital User
1. Sign in with your official hospital staff account.
2. Open **Hospital Portal → Register Your Hospital**.
3. Enter institution name, license number, hospital type, address, PIN code, official email, phone/STD landline, and authorized representative details, then submit.
4. Wait for a **Super Administrator** to approve your hospital.
5. Return to **Hospital Portal** anytime to view your verification status, update contact details, check regional **Emergency Requests**, and view **Notifications**.

### Quick Start 5: Administrator
1. Sign in with your administrator email (for first-time setup, use the email configured in `ADMIN_BOOTSTRAP_EMAIL` and click **Claim Initial Admin Access** on **Dashboard**).
2. Click **Admin** in the dark navy utility bar (or **Open Admin Dashboard** in Dashboard).
3. Review new registrations under **Donor Verification & Moderation** and click **Approve** (or **Suspend** for invalid/reported profiles).
4. *(Super Admins only)* Open **Hospital Verification** to **Approve**, **Reject**, or **Suspend** registered hospitals.
5. Monitor **Emergency Requests** (mark **Fulfilled** or **Close**) and review **Inquiries & Organ Awareness** submissions.

---

## Glossary of Important Terms

- **Approved Donor:** A volunteer blood donor whose registration has been reviewed and approved by an administrator so their masked profile appears in **Find Blood**.
- **Pending Status:** The waiting state for newly registered blood donors or hospitals before an administrator verifies them.
- **Display Name:** A privacy-friendly shortened name shown in public donor search (for example, `Rahul S.` instead of full name and phone number).
- **Phone Sharing Consent (`phone_share_consent`):** A donor setting that allows LifeLink to show their mobile number, **Call Now**, and **Copy Number** buttons—and *only* to requesters they explicitly approve.
- **WhatsApp Consent (`whatsapp_consent`):** An optional donor setting allowing an **Open WhatsApp** link to appear for approved requesters alongside phone sharing.
- **Revoke Access:** A button in the donor's Dashboard that cancels a previously approved contact request and immediately hides the donor's phone number from that requester.
- **NOTTO:** *National Organ & Tissue Transplant Organisation* — the official Government of India body that manages legal organ donation pledges (`https://notto.mohfw.gov.in/`).
- **THOTA:** *Transplantation of Human Organs and Tissues Act* — Indian law governing organ donation and prohibiting commercial organ trading.
- **e-RaktKosh:** The Government of India's official centralized blood bank stock portal (`https://eraktkosh.mohfw.gov.in/`).
- **Super Admin (`super_admin`):** The highest administrator role in LifeLink, uniquely authorized to approve, reject, or suspend hospital registrations.
- **Row Level Security (RLS):** Database-level security rules in PostgreSQL/Supabase ensuring users can read or edit only records they are authorized to access.

---

## Short Summary of LifeLink Features

**LifeLink – Blood & Organ Donor Network** is a full-stack community healthcare coordination platform built with React, TypeScript, Tailwind CSS, Express (`server.ts`), OpenStreetMap (Leaflet), and Supabase (PostgreSQL + Auth + Row Level Security):

- **Bilingual Interface:** Instant **English / Kannada (`ಕನ್ನಡ`)** toggle across navigation, homepage guidance, and major page headers.
- **Privacy-First Blood Donor Directory & Map:** Filters approved donors by blood group, state, district, village/taluk, and availability without ever exposing phone numbers publicly.
- **Consent-Protected Contact Workflow:** Signed-in requesters submit a contact request; donors approve, decline, or **Revoke Access** from their Dashboard. **Call Now** (`tel:`), **Copy Number**, and **Open WhatsApp** (`wa.me`) unlock only when per-request approval and donor consent settings are both active.
- **Emergency Blood Request Board:** Post hospital requests with priority levels, view masked vs. authenticated details, auto-expire past-due requests, let verified donors respond with consent, and mark requests **Fulfilled** or **Closed**.
- **Organ Donation Awareness (NOTTO):** Educational resource with organs/tissues guides, myths vs. facts, strict non-allocation medical/legal disclaimers, external links to `notto.mohfw.gov.in`, and a voluntary awareness interest form.
- **Hospital & Blood Bank Portal:** Institutional registration with license validation, verified public hospital directory, editable hospital profile, verification-gated regional emergency requests, and a Phase 2 Blood Inventory preview.
- **Role-Based Admin Operations Console:** Atomic one-time Super Admin bootstrap (`claim_initial_super_admin`), donor approval/suspension and abuse-report moderation, Super Admin hospital verification, emergency request management, and inquiry/organ-awareness logs.

---

## Student Demonstration Script for College Judges

*(Estimated presentation time: 4–5 minutes. Open the website on the Home page before starting.)*

### Step 1: Introduction & Problem Statement (30 seconds)
> *"Good morning, respected judges. Our project is **LifeLink – Blood & Organ Donor Network**, a community healthcare coordination web app built for villages, Gram Panchayats, and towns across India.*  
> *During medical emergencies, families waste critical hours calling around for blood, while social media forwards expose donors' personal phone numbers to spam. LifeLink solves this by combining location-based donor discovery with strict privacy and consent controls."*

### Step 2: Homepage, Bilingual Accessibility & Live Database Stats (45 seconds)
*(Point to the dark navy utility bar and scroll down Home)*  
> *"Here on the Home page, everything is backed by a live PostgreSQL database in Supabase—not dummy numbers. Notice our one-click **English / Kannada** language switcher at the top so rural citizens and Gram Panchayat coordinators can use it comfortably. Below, users can see live donor counts by blood group and click any group like `O+` to jump straight to search."*

### Step 3: Privacy-First Donor Search & Map (45 seconds)
*(Click **Find Blood**)*  
> *"On **Find Blood**, families can filter by blood group, state, district, village or taluk, and availability, alongside an interactive OpenStreetMap. Notice an important security feature: only **admin-approved** donors appear here, and their full names and mobile numbers are completely hidden—you only see a masked display name like `Rahul S.` and their district. To reach a donor, a signed-in user clicks **Request Contact** and sends their hospital details."*

### Step 4: Donor Consent, Call Now, WhatsApp & Revoke Access (60 seconds)
*(Switch to **My Account Dashboard** or explain the two-sided workflow)*  
> *"Inside **My Account Dashboard**, donors control everything. When a contact request arrives, the donor can click **Approve & Share Contact** or **Decline**. Only when **both** the specific request is approved **and** the donor has enabled mobile-sharing consent does the requester unlock **Call Now**, **Copy Number**, and **Open WhatsApp** buttons. And if the donor later clicks **Revoke Access**, those buttons and the phone number disappear immediately."*

### Step 5: Emergency Requests, Hospital Portal & Organ Awareness (45 seconds)
*(Briefly click **Emergency**, **Hospital Portal**, and **Organ Donation**)*  
> *"We also built an **Emergency Blood Requests** board where hospitals or families post urgent needs and verified donors can pledge help, plus a **Hospital & Blood Bank Portal** where institutions register with their license number and wait for Super Admin verification before entering the verified directory.*  
> *For **Organ Donation**, we strictly follow Indian law under THOTA: LifeLink educates users, clears myths, records voluntary awareness interest, and directs them straight to the Government of India's official **NOTTO** portal—without illegally matching or allocating organs."*

### Step 6: Admin Governance & Security Architecture (30 seconds)
*(Briefly show **Admin** console if signed in as admin, or summarize security)*  
> *"Finally, our **Administrator Operations Console** uses role-based access, PostgreSQL Row Level Security, and an atomic database-locked bootstrap so no unauthorized user can claim admin access or bypass verification. Thank you—we would be happy to answer any questions!"*
