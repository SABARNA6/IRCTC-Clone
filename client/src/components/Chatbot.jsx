import { useState } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "Hi! I'm AskDisha, your railway booking assistant. How can I help you today?",
      sender: 'bot',
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');

  const quickActions = [
    "Book Ticket",
    "PNR Status", 
    "Train Status",
    "Cancel Ticket"
  ];

  const handleSendMessage = (message = inputMessage) => {
    if (!message.trim()) return;

    const userMessage = {
      id: Date.now(),
      text: message,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');

    // Simulate bot response
    setTimeout(() => {
      const botResponse = getBotResponse(message);
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        text: botResponse,
        sender: 'bot',
        timestamp: new Date()
      }]);
    }, 1000);
  };

  const getBotResponse = (message) => {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('book') || lowerMessage.includes('ticket')) {
      return "I can help you book train tickets! Please go to the home page and use the search form to find available trains. You can search by source, destination, and travel date.";
    }
    
    if (lowerMessage.includes('pnr') || lowerMessage.includes('status')) {
      return "To check your PNR status, please go to the PNR Status page from the navigation menu. Enter your 10-digit PNR number to get real-time status updates.";
    }
    
    if (lowerMessage.includes('cancel')) {
      return "To cancel your ticket, please visit 'My Bookings' page from the user menu. You can view all your bookings and cancel eligible tickets from there.";
    }
    
    if (lowerMessage.includes('train status') || lowerMessage.includes('running status')) {
      return "For live train running status, please check the 'Train Status' section. You can track your train's current location and expected arrival times.";
    }
    
    if (lowerMessage.includes('help') || lowerMessage.includes('support')) {
      return "I'm here to help! You can:\n• Book train tickets\n• Check PNR status\n• View booking history\n• Get train information\n• Find hotels and meals\n\nWhat would you like to do?";
    }
    
    return "I understand you're asking about railway services. I can help you with booking tickets, checking PNR status, train information, and more. Please let me know what specific assistance you need!";
  };

  const handleQuickAction = (action) => {
    handleSendMessage(action);
  };

  return (
    <div className="fixed bottom-6 right-6 z-40">
      {/* Collapsed State */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white rounded-full w-16 h-16 flex items-center justify-center shadow-lg transition-all duration-300 hover:scale-110"
        >
          <MessageCircle className="w-6 h-6" />
        </button>
      )}

      {/* Expanded State */}
      {isOpen && (
        <div className="bg-white rounded-xl shadow-2xl w-80 h-96 flex flex-col">
          {/* Header */}
          <div className="bg-irctc-blue-600 text-white p-4 rounded-t-xl flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <MessageCircle className="w-5 h-5" />
              <span className="font-semibold">AskDisha</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="hover:text-gray-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`${
                  message.sender === 'bot' 
                    ? 'bg-gray-100 text-gray-800' 
                    : 'bg-irctc-blue-100 text-irctc-blue-900 ml-8'
                } rounded-lg p-3 max-w-xs text-sm whitespace-pre-line`}
              >
                {message.text}
              </div>
            ))}
            
            {/* Quick Actions */}
            {messages.length === 1 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {quickActions.map((action) => (
                  <button
                    key={action}
                    onClick={() => handleQuickAction(action)}
                    className="bg-irctc-blue-100 text-irctc-blue-800 px-3 py-2 rounded-lg text-xs hover:bg-irctc-blue-200 transition-colors"
                  >
                    {action}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-4 border-t">
            <div className="flex space-x-2">
              <Input
                type="text"
                placeholder="Type your message..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                className="flex-1 text-sm"
              />
              <Button
                onClick={() => handleSendMessage()}
                className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white px-3"
                size="sm"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chatbot;
