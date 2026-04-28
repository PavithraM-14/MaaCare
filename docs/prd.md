# Requirements Document

## 1. Application Overview

**Application Name**: MaaCare

**Description**: MaaCare is an AI-powered maternal healthcare and postpartum depression early detection platform designed for rural Indian mothers and ASHA (Accredited Social Health Activist) workers. The platform provides conversational healthcare support, emotional wellbeing monitoring, and risk assessment through WhatsApp messaging, enabling early intervention for high-risk cases.

## 2. Users and Usage Scenarios

**Target Users**:
- Primary Users: Pregnant and postpartum mothers in rural India
- Secondary Users: ASHA workers (community health workers)

**Core Usage Scenarios**:
- Mothers communicate with AI chatbot via WhatsApp for healthcare guidance and emotional support
- System monitors maternal mental health and detects postpartum depression risks
- ASHA workers review patient status, risk alerts, and conversation history through dashboard
- System triggers real-time alerts for high-risk cases requiring immediate attention

## 3. Page Structure and Functional Description

### 3.1 Page Structure

```
MaaCare Platform
├── WhatsApp Interface (Mother-facing)
│   └── AI Chatbot Conversation
├── ASHA Worker Dashboard (Web)
│   ├── Login Page
│   ├── Dashboard Home
│   ├── Mother Details Page
│   └── Alerts Page
```

### 3.2 WhatsApp AI Chatbot (Mother Interface)

**Purpose**: Provide conversational healthcare support and emotional wellbeing monitoring for mothers

**Core Functions**:
- Receive incoming messages from mothers via WhatsApp
- Generate empathetic, healthcare-safe responses using AI
- Ask emotional wellbeing check-in questions
- Detect danger signs and high-risk symptoms
- Store conversation history for each mother
- Auto-create mother profile upon first contact using phone number
- Support multilingual conversations (English, Hindi, and other Indian languages)
- Provide pregnancy and postpartum care guidance
- Avoid direct medical diagnosis, suggest contacting ASHA worker for serious symptoms

**Conversation Flow**:
- Mother sends message → System receives via webhook → AI generates response → System sends reply → Conversation stored in database

### 3.3 Login Page

**Purpose**: Authenticate ASHA workers before accessing dashboard

**Core Functions**:
- Input fields for phone number and password
- Login button to submit credentials
- Display error message for invalid credentials
- Redirect to Dashboard Home upon successful authentication

### 3.4 Dashboard Home

**Purpose**: Provide overview of all assigned mothers and their risk status

**Core Functions**:
- Display patient cards for all assigned mothers
- Show key information per mother: name, pregnancy week/postpartum status, latest PPD score, risk level
- Color-code risk levels: HIGH (red), WATCH (yellow), LOW (green)
- Display high-risk alerts section showing recent critical cases
- Show summary statistics: total mothers, high-risk count, recent alerts
- Provide navigation to Mother Details Page by clicking patient card
- Display trend charts showing risk distribution and PPD score trends over time

### 3.5 Mother Details Page

**Purpose**: View detailed information and conversation history for individual mother

**Core Functions**:
- Display mother profile: name, phone, language preference, pregnancy week or due date
- Show PPD score history with timestamps
- Display current risk level with visual indicator
- Show latest AI-generated summary of mother's condition
- Display complete conversation history with timestamps
- Show trend chart of PPD scores over time
- Provide option to view related alerts

### 3.6 Alerts Page

**Purpose**: Display all high-risk alerts requiring immediate attention

**Core Functions**:
- List all alerts sorted by creation time (newest first)
- Show alert details: mother name, risk level, AI-generated summary, timestamp
- Provide filtering by risk level and date range
- Link to Mother Details Page for each alert
- Mark alerts as reviewed (optional)

## 4. Business Rules and Logic

### 4.1 Mother Profile Management

- System automatically creates new mother profile when receiving message from unregistered phone number
- Each mother identified uniquely by phone number
- Mother profile stores: name, phone, language preference, pregnancy week, due date, PPD scores array, conversation history, risk level, latest summary

### 4.2 AI Response Generation

**System Behavior**:
- AI acts as empathetic maternal healthcare assistant
- Provides supportive, safe, simple healthcare guidance
- Conducts emotional wellbeing check-ins through conversational questions
- Never replaces doctors or provides direct medical diagnosis
- Escalates high-risk symptoms by suggesting ASHA worker contact

**Response Guidelines**:
- Use simple, culturally appropriate language
- Show empathy and emotional support
- Ask follow-up questions to assess mental state
- Provide reassurance for normal symptoms
- Recognize danger signs and respond appropriately

### 4.3 PPD Risk Scoring System

**Risk Assessment Process**:
- AI asks conversational emotional wellbeing questions during chat
- System analyzes responses for depression indicators
- Generates PPD score based on conversation content
- Stores score with timestamp in mother's profile

**Risk Level Classification**:
- LOW: No significant depression indicators detected
- WATCH: Some concerning signs present, requires monitoring
- HIGH: Multiple depression indicators or severe symptoms detected

**Keyword Detection**:
- System monitors for keywords indicating depression: sad, hopeless, crying, anxious, tired, panic, self-harm, suicide, hurt myself
- Self-harm keywords trigger immediate critical alert

**Scoring Frequency**:
- PPD assessment conducted periodically during conversations
- Score updated after significant emotional discussions
- Risk level recalculated with each new score

### 4.4 Alert Generation

**Alert Triggers**:
- HIGH risk level detected from PPD scoring
- Self-harm or suicide-related keywords detected in conversation
- Severe physical symptoms mentioned (heavy bleeding, severe pain, high fever)

**Alert Content**:
- Mother ID and name
- Risk level (HIGH or CRITICAL)
- AI-generated summary of concerning symptoms or statements
- Timestamp of alert creation

**Alert Delivery**:
- Real-time notification to assigned ASHA worker dashboard
- Alert stored in database for tracking and review

### 4.5 ASHA Worker Assignment

- Each ASHA worker assigned to specific mothers based on village/district
- ASHA worker profile stores: name, phone, village, district, array of assigned mother IDs
- Dashboard displays only assigned mothers for each ASHA worker

### 4.6 Conversation History Management

- All WhatsApp messages stored with timestamps
- Conversation history includes both mother messages and AI responses
- History accessible through Mother Details Page
- Used for context in future AI responses and risk assessment

### 4.7 Multilingual Support

- System detects language from mother's messages
- AI generates responses in detected language
- Supported languages: English, Hindi, and other major Indian languages
- Language preference stored in mother profile

## 5. Exceptions and Edge Cases

| Scenario | System Behavior |
|----------|----------------|
| First-time WhatsApp user | Auto-create mother profile, send welcome message, ask basic information (name, pregnancy status) |
| Message received from unassigned phone number | Create new mother profile, assign to default ASHA worker or based on area code |
| AI service unavailable | Send fallback message: \"Service temporarily unavailable, please try again shortly\" |
| Self-harm keyword detected | Immediately generate CRITICAL alert, send urgent response encouraging immediate help-seeking |
| Mother sends non-text content (image, video) | Respond: \"I can only read text messages. Please describe your concern in words\" |
| ASHA worker login with invalid credentials | Display error message: \"Invalid phone number or password\" |
| No conversation history available | Display message: \"No conversation history yet\" on Mother Details Page |
| Mother switches language mid-conversation | Detect new language, continue conversation in new language, update language preference |
| Multiple messages sent rapidly | Process messages in order, maintain conversation context |
| PPD score calculation fails | Log error, use previous risk level, notify system administrator |
| Dashboard API request fails | Display error message: \"Unable to load data, please refresh\" |

## 6. Acceptance Criteria

1. Mother sends WhatsApp message to system
2. System receives message, identifies mother by phone number, generates AI response
3. AI response sent back to mother via WhatsApp
4. System analyzes conversation for PPD risk indicators and generates score
5. If HIGH risk detected, system creates alert visible on ASHA worker dashboard
6. ASHA worker logs into dashboard using phone and password
7. Dashboard displays all assigned mothers with color-coded risk levels
8. ASHA worker clicks on high-risk mother card to view details
9. Mother Details Page shows complete conversation history and PPD score trend
10. ASHA worker reviews alert and conversation to determine intervention needed

## 7. Features Not Included in Current Scope

- Voice note transcription and processing (architecture prepared but not implemented)
- Video call functionality between mothers and ASHA workers
- Appointment scheduling system
- Prescription management
- Integration with hospital electronic health records
- SMS notifications (only WhatsApp supported)
- Mobile app for ASHA workers (web dashboard only)
- Automated reminders for prenatal checkups
- Nutrition tracking and recommendations
- Baby growth tracking
- Community forum for mothers
- Multi-factor authentication for ASHA workers
- Advanced analytics and reporting dashboards
- Export conversation history to PDF
- Integration with government health databases
- Telemedicine consultation booking
- Payment processing for services
- Family member access to mother's information
- Offline mode for dashboard
- Push notifications for mobile devices