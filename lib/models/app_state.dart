import 'package:flutter/material.dart';
import '../models/models.dart';

class AppState extends ChangeNotifier {
  bool isDarkMode = false;
  int currentTab = 0;

  final Tenant tenant = Tenant(
    name: 'Aisha Khan',
    room: 'G-101, Ground Floor',
    pgName: 'LaES1 PG',
    avatar: '',
    rewardPoints: 120,
  );

  final List<Payment> payments = [
    Payment(month: 'Feb 2026', amount: 6500, status: 'paid', date: DateTime(2026, 2, 4)),
    Payment(month: 'Jan 2026', amount: 6500, status: 'paid', date: DateTime(2026, 1, 2)),
    Payment(month: 'Dec 2025', amount: 6500, status: 'late', date: DateTime(2025, 12, 23)),
    Payment(month: 'Nov 2025', amount: 6500, status: 'paid', date: DateTime(2025, 11, 3)),
    Payment(month: 'Oct 2025', amount: 6500, status: 'paid', date: DateTime(2025, 10, 1)),
  ];

  final List<MaintenanceTicket> tickets = [
    MaintenanceTicket(
      id: '#1920',
      title: 'Water leakage',
      description: 'Water leaking from bathroom tap',
      status: 'resolved',
      createdAt: DateTime(2026, 11, 1),
      category: 'Plumbing',
    ),
    MaintenanceTicket(
      id: '#300',
      title: 'Light issue',
      description: 'Room light not working',
      status: 'pending',
      createdAt: DateTime(2026, 11, 16),
      category: 'Electrical',
    ),
    MaintenanceTicket(
      id: '#285',
      title: 'Fan repair needed',
      description: 'Ceiling fan making noise',
      status: 'in_progress',
      createdAt: DateTime(2026, 1, 10),
      category: 'Electrical',
    ),
  ];

  final List<Expense> expenses = [
    Expense(
      title: 'Electricity',
      totalAmount: 1200,
      roommates: ['Aisha', 'Sara', 'Fatima'],
      splits: {'Aisha': 400, 'Sara': 400, 'Fatima': 400},
      status: 'paid',
      date: DateTime(2026, 2, 3),
    ),
    Expense(
      title: 'Wi-Fi',
      totalAmount: 600,
      roommates: ['Aisha', 'Sara', 'Fatima'],
      splits: {'Aisha': 200, 'Sara': 200, 'Fatima': 200},
      status: 'pending',
      date: DateTime(2026, 2, 3),
    ),
    Expense(
      title: 'Groceries',
      totalAmount: 900,
      roommates: ['Aisha', 'Sara', 'Fatima'],
      splits: {'Aisha': 300, 'Sara': 300, 'Fatima': 300},
      status: 'partial',
      date: DateTime(2026, 2, 5),
    ),
  ];


  final List<Notice> notices = [
    Notice(
      title: 'Water Supply Maintenance Tomorrow',
      content: 'Water supply will be interrupted from 10AM to 2PM on April 26 due to tank cleaning.',
      date: DateTime(2026, 4, 25),
      type: 'maintenance',
    ),
    Notice(
      title: 'Rent Payment Due Reminder',
      content: 'Please pay your February rent by Feb 5 to avoid late fees.',
      date: DateTime(2026, 2, 5),
      type: 'payment',
    ),
    Notice(
      title: 'Festival Celebration',
      content: 'Join us for the festival celebration on Feb 1 in the common area!',
      date: DateTime(2026, 2, 1),
      type: 'event',
    ),
  ];

  final List<ChatMessage> wardenChat = [
    ChatMessage(sender: 'Warden', message: 'Hello! How can I help you?', time: DateTime(2026, 2, 10, 9, 0), isMe: false),
    ChatMessage(sender: 'Aisha', message: 'The water heater in my room is not working.', time: DateTime(2026, 2, 10, 9, 5), isMe: true),
    ChatMessage(sender: 'Warden', message: 'I\'ll send the maintenance team tomorrow morning.', time: DateTime(2026, 2, 10, 9, 10), isMe: false),
    ChatMessage(sender: 'Aisha', message: 'Thank you!', time: DateTime(2026, 2, 10, 9, 12), isMe: true),
  ];

  final List<ChatMessage> roommateChat = [
    ChatMessage(sender: 'Sara', message: 'Hey! Are you coming for dinner tonight?', time: DateTime(2026, 2, 10, 18, 0), isMe: false),
    ChatMessage(sender: 'Aisha', message: 'Yes! Give me 30 mins.', time: DateTime(2026, 2, 10, 18, 5), isMe: true),
    ChatMessage(sender: 'Fatima', message: 'I\'ll order from outside, anyone want to join?', time: DateTime(2026, 2, 10, 18, 10), isMe: false),
  ];

  final List<TenantBadge> badges = [
    TenantBadge(name: 'On-Time Payer', icon: '⭐', description: 'Paid rent on time 3 months in a row', earned: true),
    TenantBadge(name: 'Super Tenant', icon: '🏆', description: 'Top rated tenant of the month', earned: false),
    TenantBadge(name: 'Early Bird', icon: '🌅', description: 'Paid rent 5 days before due date', earned: true),
    TenantBadge(name: 'Clean Champion', icon: '✨', description: 'Received 5-star cleanliness rating', earned: false),
    TenantBadge(name: 'Community Star', icon: '🌟', description: 'Participated in 3 community events', earned: false),
  ];
  void toggleDarkMode() {
    isDarkMode = !isDarkMode;
    notifyListeners();
  }

  void setTab(int index) {
    currentTab = index;
    notifyListeners();
  }
}
