# 🏠 Tenant Dashboard App — Flutter

A full-featured mobile app for PG/Hostel tenants built with Flutter & Dart.

---

## 📁 Project Structure

```
tenant_dashboard/
├── lib/
│   ├── main.dart                    ← App entry point + Bottom Navigation
│   ├── theme/
│   │   └── app_theme.dart           ← Colors, typography, theme
│   ├── models/
│   │   ├── models.dart              ← Data models (Tenant, Payment, Ticket...)
│   │   └── app_state.dart           ← State management (Provider)
│   ├── widgets/
│   │   └── common_widgets.dart      ← Reusable UI components
│   └── screens/
│       ├── home_screen.dart         ← 🏠 Dashboard (rent card, quick actions, AI alerts)
│       ├── rent_screen.dart         ← 💳 Rent & Payments + Expense Split
│       ├── maintenance_screen.dart  ← 🛠 Complaints + Timeline + Chat
│       ├── visitors_screen.dart     ← 👥 Visitor Mgmt + Notice Board + QR Code
│       ├── profile_screen.dart      ← 👤 Profile + Roommates + Emergency Contacts
│       ├── emergency_screen.dart    ← 🚨 SOS Button + Emergency Actions
│       ├── rewards_screen.dart      ← 🎮 Points + Badges + Redeem
│       └── chat_screen.dart         ← 💬 Chat with Warden/Roommates
├── android/
│   └── app/src/main/AndroidManifest.xml
└── pubspec.yaml
```

---

## 🚀 How to Run

### Prerequisites
1. Install Flutter SDK: https://flutter.dev/docs/get-started/install
2. Install Android Studio or VS Code with Flutter extension
3. Set up an Android Emulator or connect a physical device

### Steps

```bash
# 1. Navigate to the project folder
cd tenant_dashboard

# 2. Get dependencies
flutter pub get

# 3. Check your devices
flutter devices

# 4. Run the app
flutter run

# Or run on specific device
flutter run -d emulator-5554

# Build APK for sharing
flutter build apk --release
# APK will be at: build/app/outputs/flutter-apk/app-release.apk
```

---

## ✨ All Features Included

| Screen | Features |
|--------|----------|
| 🏠 **Home** | Profile header, Rent summary card with Pay Now, Quick Actions, AI Smart Alerts, Rewards section, Recent activity |
| 💳 **Rent & Payments** | Rent status, Payment breakdown, Pay Now button (UPI/Card/Wallet), Payment history, Digital receipts, Expense split, AI insights |
| 🛠 **Maintenance** | Create ticket (with categories & photo upload), Ticket list, Status timeline tracker, Chat with maintenance staff |
| 👥 **Visitors** | Pre-register visitor form, QR code display, Visitor status, Visitor history, Notice board (maintenance/events/payment) |
| 👤 **Profile** | Tenant details, Room info, Roommates (with rent status), Emergency contacts, Payment preferences, Dark mode toggle, Logout |
| 🚨 **Emergency SOS** | Animated pulsing SOS button, Alert confirmation, Call Warden/Security/Ambulance, Share location, Emergency tips |
| 🎮 **Rewards** | Points dashboard, Badges grid (earned/locked), How to earn guide, Redeem section |
| 💬 **Chat** | Chat list (Warden, Roommates, Maintenance), Real-time-style chat UI with send/receive |

---

## 🎨 Design Highlights

- ✅ Modern flat UI with rounded cards
- ✅ Blue primary theme (`#2563EB`)
- ✅ Green/Orange/Red status colors
- ✅ Dark mode toggle
- ✅ Smooth bottom navigation with 5 tabs
- ✅ Gradient cards for rent & SOS
- ✅ Animated pulse effect on SOS button
- ✅ Status badges across all screens
- ✅ Modal bottom sheets for forms
- ✅ Mobile-first responsive design

---

## 📦 Dependencies

```yaml
provider: ^6.1.1       # State management
intl: ^0.19.0          # Date formatting
fl_chart: ^0.68.0      # Charts (optional)
qr_flutter: ^4.1.0     # QR code generation
percent_indicator: ^4.2.3  # Progress bars
```

---

Built with ❤️ using Flutter & Dart
