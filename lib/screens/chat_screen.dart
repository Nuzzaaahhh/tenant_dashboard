import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:socket_io_client/socket_io_client.dart' as IO;
import '../theme/app_theme.dart';
import '../widgets/common_widgets.dart';
import 'package:tenant_dashboard/config/api_config.dart';


// ─────────────────────────────────────────────
// CHAT LIST SCREEN — shows all conversations
// ─────────────────────────────────────────────
class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key});
  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {

  static const String token   = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJhaXNoYUBleGFtcGxlLmNvbSIsIm5hbWUiOiJBaXNoYSBLaGFuIiwicm9vbV9pZCI6MSwicm9vbV9ubyI6IjEwMSIsInBnX2lkIjoxLCJwZ19uYW1lIjoiTGl2ZXhhIFBHIiwiaWF0IjoxNzcyNzY3MTU2LCJleHAiOjE3NzMzNzE5NTZ9.NtRiYzzRoX3MEDd4V0th-81kEq8_V-5oY8us0BjjLMA';

  List<Map<String, dynamic>> _conversations = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _fetchConversations();
  }

  Future<void> _fetchConversations() async {
    try {
      final res = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/chat/conversations'),
        headers: {'Authorization': 'Bearer $token'},
      );
      if (res.statusCode == 200) {
        setState(() {
          _conversations = List<Map<String, dynamic>>.from(jsonDecode(res.body)['data']);
          _loading = false;
        });
      } else {
        setState(() => _loading = false);
      }
    } catch (e) {
      debugPrint('fetchConversations error: $e');
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.bgLight,
      appBar: AppBar(
        title: const Text('Messages'),
        automaticallyImplyLeading: true,
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _conversations.isEmpty
              ? const Center(child: Text('No conversations yet', style: TextStyle(color: AppTheme.textMid)))
              : ListView.separated(
                  padding: const EdgeInsets.all(16),
                  itemCount: _conversations.length,
                  separatorBuilder: (_, __) => const Divider(height: 1),
                  itemBuilder: (context, i) {
                    final c = _conversations[i];
                    final isAdmin = c['type'] == 'admin';
                    return ListTile(
                      contentPadding: const EdgeInsets.symmetric(vertical: 8),
                      leading: AvatarWidget(
                        name: c['name'],
                        size: 48,
                        backgroundColor: isAdmin ? AppTheme.primary : AppTheme.secondary,
                      ),
                      title: Row(
                        children: [
                          Text(c['name'], style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15, color: AppTheme.textDark)),
                          if (isAdmin) ...[
                            const SizedBox(width: 6),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(color: AppTheme.primaryLight, borderRadius: BorderRadius.circular(8)),
                              child: const Text('Admin', style: TextStyle(fontSize: 10, color: AppTheme.primary, fontWeight: FontWeight.w600)),
                            ),
                          ],
                        ],
                      ),
                      subtitle: Text(c['last_message'] ?? 'Start a conversation...',
                          style: const TextStyle(fontSize: 12, color: AppTheme.textMid),
                          maxLines: 1, overflow: TextOverflow.ellipsis),
                      trailing: c['unread_count'] > 0
                          ? Container(
                              width: 22, height: 22,
                              decoration: BoxDecoration(color: AppTheme.primary, borderRadius: BorderRadius.circular(11)),
                              child: Center(child: Text('${c['unread_count']}',
                                  style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700))),
                            )
                          : null,
                      onTap: () => Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => ChatDetailScreen(
                          name: c['name'],
                          receiverId: c['id'],
                          receiverType: c['type'],
                          color: isAdmin ? AppTheme.primary : AppTheme.secondary,
                          token: token,
                        )),
                      ).then((_) => _fetchConversations()),
                    );
                  },
                ),
    );
  }
}

// ─────────────────────────────────────────────
// CHAT DETAIL SCREEN — actual chat with socket
// ─────────────────────────────────────────────
class ChatDetailScreen extends StatefulWidget {
  final String name;
  final int receiverId;
  final String receiverType;
  final Color color;
  final String token;

  const ChatDetailScreen({
    super.key,
    required this.name,
    required this.receiverId,
    required this.receiverType,
    required this.color,
    required this.token,
  });

  @override
  State<ChatDetailScreen> createState() => _ChatDetailScreenState();
}

class _ChatDetailScreenState extends State<ChatDetailScreen> {
  
  static const String socketUrl  = 'http://localhost:5000';

  final TextEditingController _msgController = TextEditingController();
  final ScrollController _scrollController   = ScrollController();

  List<Map<String, dynamic>> _messages = [];
  IO.Socket? _socket;
  bool _loading = true;
  int? _myId;

  @override
  void initState() {
    super.initState();
    _getMyId();
    _fetchMessages();
    _connectSocket();
  }

  void _getMyId() {
    try {
      final parts  = widget.token.split('.');
      final payload = jsonDecode(utf8.decode(base64Url.decode(base64Url.normalize(parts[1]))));
      _myId = payload['id'];
    } catch (_) {}
  }

  Future<void> _fetchMessages() async {
    try {
      final res = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/chat/messages/${widget.receiverId}?type=${widget.receiverType}'),
        headers: {'Authorization': 'Bearer ${widget.token}'},
      );
      if (res.statusCode == 200) {
        setState(() {
          _messages = List<Map<String, dynamic>>.from(jsonDecode(res.body)['data']);
          _loading  = false;
        });
        _scrollToBottom();
      } else {
        setState(() => _loading = false);
      }
    } catch (e) {
      debugPrint('fetchMessages error: $e');
      setState(() => _loading = false);
    }
  }

  void _connectSocket() {
    _socket = IO.io(socketUrl, <String, dynamic>{
      'transports': ['websocket'],
      'auth': {'token': widget.token},
    });

    _socket!.on('connect', (_) => debugPrint('Socket connected'));

    _socket!.on('receive_message', (data) {
      final msg = Map<String, dynamic>.from(data);
      if (msg['sender_id'] == widget.receiverId) {
        setState(() => _messages.add(msg));
        _scrollToBottom();
      }
    });

    _socket!.on('message_sent', (data) {
      // Already added optimistically, update with server id
      final msg = Map<String, dynamic>.from(data);
      setState(() {
        final idx = _messages.indexWhere((m) => m['_temp'] == true);
        if (idx != -1) _messages[idx] = msg;
      });
    });

    _socket!.on('disconnect', (_) => debugPrint('Socket disconnected'));
  }

  void _sendMessage() {
    final text = _msgController.text.trim();
    if (text.isEmpty) return;

    // Optimistic UI
    final tempMsg = {
      '_temp': true,
      'sender_id': _myId,
      'sender_type': 'tenant',
      'receiver_id': widget.receiverId,
      'message': text,
      'created_at': DateTime.now().toIso8601String(),
    };
    setState(() => _messages.add(tempMsg));
    _msgController.clear();
    _scrollToBottom();

    // Send via socket
    _socket?.emit('send_message', {
      'receiver_id': widget.receiverId,
      'receiver_type': widget.receiverType,
      'message': text,
    });
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  @override
  void dispose() {
    _socket?.disconnect();
    _msgController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.bgLight,
      appBar: AppBar(
        titleSpacing: 0,
        title: Row(
          children: [
            AvatarWidget(name: widget.name, size: 36, backgroundColor: widget.color),
            const SizedBox(width: 10),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(widget.name, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                Text(widget.receiverType == 'admin' ? 'Admin / Warden' : 'Roommate',
                    style: const TextStyle(fontSize: 11, color: AppTheme.textMid)),
              ],
            ),
          ],
        ),
      ),
      body: Column(
        children: [
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _messages.isEmpty
                    ? const Center(child: Text('No messages yet. Say hi! 👋', style: TextStyle(color: AppTheme.textMid)))
                    : ListView.builder(
                        controller: _scrollController,
                        padding: const EdgeInsets.all(16),
                        itemCount: _messages.length,
                        itemBuilder: (_, i) {
                          final m   = _messages[i];
                          final isMe = m['sender_id'] == _myId && m['sender_type'] == 'tenant';
                          return _buildBubble(m['message'], isMe, m['created_at']);
                        },
                      ),
          ),
          // Input
          Container(
            padding: const EdgeInsets.all(16),
            decoration: const BoxDecoration(
              color: Colors.white,
              border: Border(top: BorderSide(color: AppTheme.border)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _msgController,
                    textCapitalization: TextCapitalization.sentences,
                    onSubmitted: (_) => _sendMessage(),
                    decoration: InputDecoration(
                      hintText: 'Type a message...',
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(24), borderSide: const BorderSide(color: AppTheme.border)),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                      filled: true, fillColor: AppTheme.bgLight,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                GestureDetector(
                  onTap: _sendMessage,
                  child: Container(
                    width: 44, height: 44,
                    decoration: BoxDecoration(color: AppTheme.primary, borderRadius: BorderRadius.circular(22)),
                    child: const Icon(Icons.send, color: Colors.white, size: 20),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBubble(String message, bool isMe, dynamic time) {
    return Align(
      alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.only(bottom: 10),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.72),
        decoration: BoxDecoration(
          color: isMe ? AppTheme.primary : Colors.white,
          borderRadius: BorderRadius.only(
            topLeft: const Radius.circular(16),
            topRight: const Radius.circular(16),
            bottomLeft: Radius.circular(isMe ? 16 : 4),
            bottomRight: Radius.circular(isMe ? 4 : 16),
          ),
          boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 4, offset: const Offset(0, 2))],
        ),
        child: Text(message, style: TextStyle(color: isMe ? Colors.white : AppTheme.textDark, fontSize: 14)),
      ),
    );
  }
}