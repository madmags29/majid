class FaqItem {
  final String question;
  final String answer;

  const FaqItem({required this.question, required this.answer});
}

class FaqCategory {
  final String category;
  final String icon;
  final List<FaqItem> items;

  const FaqCategory({
    required this.category,
    required this.icon,
    required this.items,
  });
}

class FaqData {
  FaqData._();

  static const List<FaqCategory> categories = [
    FaqCategory(
      category: 'General Information',
      icon: 'help_outline',
      items: [
        FaqItem(
          question: 'What is weekendtravellers.com and how does it help me?',
          answer: 'Weekend Travellers is a weekend travel publication and AI-assisted trip planner designed for 2-to-4 day getaways. It brings together curated destination guides, weather forecasts, and itinerary drafting so you can plan a short trip in minutes.',
        ),
        FaqItem(
          question: 'How does the AI-assisted trip planner work?',
          answer: 'When you enter a destination, starting city, or travel style, our planner combines curated destination data with large language model (LLM) structuring and Open-Meteo weather forecasts to draft a day-by-day itinerary. Suggested timings, routes, and costs are planning estimates—always verify live fares and opening hours before booking.',
        ),
      ],
    ),
    FaqCategory(
      category: 'Planning & Customization',
      icon: 'explore',
      items: [
        FaqItem(
          question: 'Can I customize the generated AI itineraries?',
          answer: 'Absolutely. We understand that travel is personal. Once an itinerary is generated, you can use our built-in AI chat interface to request granular changes. For example, you can say "Add more kid-friendly spots", "Switch to a luxury budget", or "Make this more outdoorsy". The AI will instantly restructure your plan while maintaining logistical integrity.',
        ),
        FaqItem(
          question: 'What kind of travel logistics are included?',
          answer: 'Every itinerary includes suggested transport between points, walking/driving distances, and estimated costs. We also provide "Best Time to Start" suggestions for each day to help you avoid peak crowds at popular attractions.',
        ),
        FaqItem(
          question: 'How do I book the suggested hotels or activities?',
          answer: 'Where hotel links are shown, they connect to third-party booking partners such as Agoda or Hotellook so you can check current pricing and availability directly on their platform. Weekend Travellers does not process payments or manage reservations.',
        ),
      ],
    ),
    FaqCategory(
      category: 'Trust & Reliability',
      icon: 'shield',
      items: [
        FaqItem(
          question: 'Are the itineraries up to date for 2026?',
          answer: 'We prioritize current data. Our model is trained to recognize seasonal variations and current travel norms for 2026. While we recommend double-checking specific opening hours for very small local businesses, our primary attraction data is updated regularly.',
        ),
        FaqItem(
          question: 'Why should I create an account?',
          answer: 'An account acts as your digital travel vault. You can save unlimited itineraries, share them with friends via private links, and access your plans offline through our mobile-responsive interface. It also allows the AI to learn your preferences over time for even better recommendations.',
        ),
        FaqItem(
          question: 'How do you handle my personal data?',
          answer: 'Security and privacy are at our core. We use industry-standard encryption for all user data and never sell your personal information to third-party ad networks.',
        ),
      ],
    ),
    FaqCategory(
      category: 'Cost & Usage',
      icon: 'credit_card',
      items: [
        FaqItem(
          question: 'Is weekendtravellers.com really free to use?',
          answer: 'Yes, the core planning engine, AI chat customization, and itinerary saving features are completely free for our users. We strive to provide the best travel planning experience without any paywalls or hidden subscriptions for the basic traveler.',
        ),
        FaqItem(
          question: 'Do you offer group planning?',
          answer: 'You can share any itinerary with travel companions so everyone can review the day-by-day plan. Multi-user collaborative editing is not currently offered.',
        ),
      ],
    ),
  ];
}
