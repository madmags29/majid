import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Search, Calendar, Smartphone, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import HomeClient from './HomeClient';
import { API_URL, IS_BUILD } from '@/lib/config';

// Revalidate homepage every hour
export const revalidate = 3600;

async function getBlogPosts() {
  const rawBackendUrl = process.env.BACKEND_URL
    || process.env.NEXT_PUBLIC_API_URL
    || 'https://backend-flax-eight-93.vercel.app';
  const backendUrl = rawBackendUrl.replace('localhost', '127.0.0.1');
  const fallbackUrl = 'https://backend-flax-eight-93.vercel.app';

  if (IS_BUILD && (backendUrl.includes('localhost') || backendUrl.includes('127.0.0.1'))) {
    return [];
  }

  for (const url of [backendUrl, ...(backendUrl !== fallbackUrl ? [fallbackUrl] : [])]) {
    try {
      const res = await fetch(`${url}/api/blog`, {
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const data = await res.json();
        return Array.isArray(data) ? data.slice(0, 10) : [];
      }
    } catch {
      // Try fallback if local backend is not running
    }
  }
  return [];
}

export default async function LandingPage() {
  const blogPosts = await getBlogPosts();

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "What are the best weekend getaways in India?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "The best weekend getaways in India depend on your starting city. From Delhi, popular spots include Rishikesh, Agra, and Jaipur. From Mumbai, Lonavala and Mahabaleshwar are top choices. Bangalore travelers often visit Coorg and Mysore."
        }
      },
      {
        "@type": "Question",
        "name": "How does an AI trip planner work for Indian destinations?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Our AI-assisted trip planner combines curated destination guides, Open-Meteo weather forecasts, and user preferences to draft a 2-day or 3-day itinerary with suggested sightseeing, food ideas, and budget estimates."
        }
      },
      {
        "@type": "Question",
        "name": "What are some budget-friendly 2-day trips in India?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Budget-friendly options include Gokarna for beach lovers, Hampi for history enthusiasts, and Munnar for nature seekers. Our AI can customize itineraries to fit your specific budget needs."
        }
      }
    ]
  };

  return (
    <div className="min-h-screen text-white flex flex-col relative overflow-x-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      
      <HomeClient initialBlogPosts={blogPosts} />

      {/* Trips from Major Cities & Planning Tools - Information Architecture */}
      <section className="py-16 px-6 relative z-20 border-t border-white/5 bg-slate-950/80">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="grid lg:grid-cols-2 gap-8">
            <div className="bg-slate-900/40 border border-white/10 rounded-3xl p-8 space-y-5">
              <h2 className="text-2xl font-black text-white tracking-tight">Weekend Trips from Major Cities</h2>
              <p className="text-sm text-slate-400">Jump straight into 2–3 day road and rail getaways tailored from your starting hub.</p>
              <div className="flex flex-wrap gap-2.5">
                {[
                  { label: 'From New Delhi', href: '/search?destination=Rishikesh&origin=New+Delhi' },
                  { label: 'From Mumbai', href: '/search?destination=Goa&origin=Mumbai' },
                  { label: 'From Bangalore', href: '/search?destination=Coorg&origin=Bangalore' },
                  { label: 'From Pune', href: '/search?destination=Mahabaleshwar&origin=Pune' },
                  { label: 'From Hyderabad', href: '/search?destination=Hampi&origin=Hyderabad' },
                  { label: 'From London', href: '/search?destination=Paris&origin=London' },
                  { label: 'From New York', href: '/search?destination=Vancouver&origin=New+York' },
                  { label: 'From Dubai', href: '/search?destination=Abu+Dhabi&origin=Dubai' },
                  { label: 'From Tokyo', href: '/search?destination=Kyoto&origin=Tokyo' },
                ].map(hub => (
                  <Link
                    key={hub.label}
                    href={hub.href}
                    className="px-4 py-2 rounded-xl bg-white/5 hover:bg-blue-600/20 border border-white/10 hover:border-blue-500/40 text-xs font-semibold text-slate-200 transition-colors"
                  >
                    {hub.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="bg-slate-900/40 border border-white/10 rounded-3xl p-8 space-y-5 flex flex-col justify-between">
              <div>
                <h2 className="text-2xl font-black text-white tracking-tight">Explore by Budget, Style &amp; Tools</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Pick a trip style for solo, couple, or family travel, or estimate costs before you book.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Budget Escapes', href: '/search?destination=Gokarna&budget=Budget' },
                  { label: 'Family Trips', href: '/search?destination=Jaipur&style=Family' },
                  { label: 'Couple Getaways', href: '/search?destination=Udaipur&style=Couples' },
                  { label: 'Solo Adventures', href: '/search?destination=Rishikesh&style=Solo' },
                ].map(item => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-purple-600/20 border border-white/10 hover:border-purple-500/40 text-xs font-semibold text-slate-200 transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/tools" className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors">
                  Budget &amp; Distance Calculators
                </Link>
                <Link href="/explore/all" className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition-colors">
                  Filter 68+ Destinations
                </Link>
                <Link href="/about" className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-bold transition-colors">
                  About Us
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Discover India - Server Rendered for SEO */}
      <section className="py-24 px-6 relative z-20 border-t border-white/5 bg-slate-900/10">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <h2 className="text-4xl md:text-5xl font-black italic tracking-tighter text-white mb-4 uppercase">Discover India</h2>
              <p className="text-xl text-slate-400 max-w-2xl">Uncover the magic of the subcontinent. From the spiritual Ghats of Rishikesh to the royal palaces of Jaipur.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { name: 'Rishikesh', slug: 'rishikesh', image: 'https://images.pexels.com/photos/17228392/pexels-photo-17228392/free-photo-of-lakshman-jhula-bridge-in-rishikesh-india.jpeg?auto=compress&cs=tinysrgb&w=600', description: 'Yoga capital of the world and Ganga vibes.' },
              { name: 'Jaipur', slug: 'jaipur', image: 'https://images.pexels.com/photos/3581364/pexels-photo-3581364.jpeg?auto=compress&cs=tinysrgb&w=600', description: 'The Pink City: Royal forts and vibrant bazaars.' },
              { name: 'Munnar', slug: 'munnar', image: 'https://images.pexels.com/photos/13691355/pexels-photo-13691355.jpeg?auto=compress&cs=tinysrgb&w=600', description: 'Rolling tea gardens and misty mountain peaks.' },
              { name: 'Udaipur', slug: 'udaipur', image: 'https://images.pexels.com/photos/11140939/pexels-photo-11140939.jpeg?auto=compress&cs=tinysrgb&w=600', description: 'City of Lakes: Romantic palaces and boat rides.' },
              { name: 'Shimla', slug: 'shimla', image: 'https://images.pexels.com/photos/20349479/pexels-photo-20349479/free-photo-of-shimla-city-view-in-winter-captured-at-night.jpeg?auto=compress&cs=tinysrgb&w=600', description: 'Colonial charm in the heart of the Himalayas.' },
            ].map((city) => (
              <Link key={city.slug} href={`/explore/${city.slug}`} className="group relative h-80 rounded-3xl overflow-hidden border border-white/10 hover:border-blue-500/50 transition-all shadow-2xl">
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent z-10" />
                <Image
                  src={city.image}
                  alt={`${city.name} Travel Guide - Weekend Travellers`}
                  fill
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
                <div className="absolute bottom-0 left-0 p-6 z-20">
                  <h3 className="text-2xl font-black text-white italic tracking-tighter mb-1">{city.name}</h3>
                  <p className="text-slate-300 text-xs mb-3 line-clamp-2">{city.description}</p>
                  <Button size="sm" className="bg-white text-slate-950 rounded-full font-bold px-4 h-8 text-xs group-hover:bg-blue-500 group-hover:text-white transition-colors">
                    Explore
                  </Button>
                </div>
              </Link>
            ))}
            <Link
              href="/explore/all"
              className="group relative h-80 rounded-3xl overflow-hidden border-2 border-dashed border-blue-500/30 hover:border-blue-500 transition-all bg-gradient-to-br from-blue-600/10 to-purple-600/10 flex flex-col items-center justify-center text-center p-8 hover:bg-blue-500/5"
            >
              <div className="w-16 h-16 rounded-full bg-blue-500/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <MapPin className="w-8 h-8 text-blue-400" />
              </div>
              <h3 className="text-2xl font-black text-white italic tracking-tighter mb-2 uppercase">More Weekend Trips</h3>
              <p className="text-slate-400 text-sm mb-6">Discover 50+ hand-picked destinations tailored for your perfect mini-break.</p>
              <div className="bg-blue-600 text-white rounded-full font-bold px-6 py-2 text-sm shadow-xl shadow-blue-900/40 transition-all">
                Browse All
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Latest Stories - Server Rendered for SEO */}
      {blogPosts.length > 0 && (
        <section className="py-24 px-6 relative z-20 border-t border-white/5 bg-[#020617]">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 text-center md:text-left">
              <div>
                <h2 className="text-4xl md:text-5xl font-black italic tracking-tighter text-white mb-4 uppercase">Latest Stories</h2>
                <p className="text-xl text-slate-400 max-w-2xl">Practical travel guides, researched destination insights and AI-assisted trip planning.</p>
              </div>
              <Link href="/blog" className="inline-flex items-center gap-2 text-blue-400 font-bold hover:text-blue-300 transition-colors uppercase tracking-widest text-xs">
                View All Stories <Search size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
              {blogPosts.map((post: { _id: string; slug: string; heroImage: string; title: string; publishedDate?: string; keyword?: string; metaDescription?: string }) => (
                <article 
                  key={post._id}
                  className="group flex flex-col h-full bg-slate-900/30 rounded-[2rem] overflow-hidden border border-slate-800/50 hover:border-blue-500/50 transition-all shadow-xl hover:shadow-2xl hover:shadow-blue-500/5"
                >
                  <Link href={`/blog/${post.slug}`} className="block relative aspect-[16/10] overflow-hidden">
                    <Image
                      src={post.heroImage}
                      alt={post.title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute top-4 left-4">
                      <span className="px-3 py-1 bg-black/60 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-widest rounded-full border border-white/10">
                        {post.keyword?.split(' ')[0] || 'Travel'}
                      </span>
                    </div>
                  </Link>
                  <div className="p-8 flex flex-col flex-1">
                    <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-slate-500 mb-4">
                      <span className="flex items-center gap-1.5 font-bold">
                        <Calendar size={12} className="text-blue-500" /> 
                        {post.publishedDate ? new Date(post.publishedDate).toLocaleDateString() : 'Recent'}
                      </span>
                    </div>
                    <h4 className="text-2xl font-bold text-white mb-4 leading-snug group-hover:text-blue-400 transition-colors">
                      <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                    </h4>
                    <p className="text-slate-400 text-sm mb-8 line-clamp-3 leading-relaxed font-medium flex-1">
                      {post.metaDescription}
                    </p>
                    <Link href={`/blog/${post.slug}`} className="text-blue-500 hover:text-blue-400 font-bold text-xs uppercase tracking-widest flex items-center gap-2 mt-auto">
                      Read Story
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Explore by Region - Server Rendered for SEO */}
      <section className="py-24 px-6 relative z-20 border-t border-white/5 bg-slate-900/20">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <h2 className="text-4xl md:text-5xl font-black italic tracking-tighter text-white mb-4 uppercase">Explore the World</h2>
              <p className="text-xl text-slate-400 max-w-2xl">Browse destination guides across India and international hubs—covering routes, seasonal timing, local food, and budget estimates.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { name: 'India', slug: 'india', image: 'https://images.pexels.com/photos/1007427/pexels-photo-1007427.jpeg?auto=compress&cs=tinysrgb&w=600', description: 'From the Himalayas to the backwaters of Kerala.' },
              { name: 'Europe', slug: 'europe', image: 'https://images.pexels.com/photos/672532/pexels-photo-672532.jpeg?auto=compress&cs=tinysrgb&w=600', description: 'Timeless cities, art, and legendary landscapes.' },
              { name: 'Asia', slug: 'asia', image: 'https://images.pexels.com/photos/2412711/pexels-photo-2412711.jpeg?auto=compress&cs=tinysrgb&w=600', description: 'Vibrant street food, temples, and tropical islands.' },
              { name: 'Japan', slug: 'tokyo', image: 'https://images.pexels.com/photos/1440476/pexels-photo-1440476.jpeg?auto=compress&cs=tinysrgb&w=600', description: 'Neon cities, ancient shrines, and cherry blossoms.' },
              { name: 'Americas', slug: 'americas', image: 'https://images.pexels.com/photos/219692/pexels-photo-219692.jpeg?auto=compress&cs=tinysrgb&w=600', description: 'Iconic skylines, national parks, and coastal escapes.' },
              { name: 'Middle East', slug: 'middle-east', image: 'https://images.pexels.com/photos/32870/pexels-photo.jpg?auto=compress&cs=tinysrgb&w=600', description: 'Desert excursions, stopovers, and winter sun.' }
            ].map((region) => (
              <Link key={region.slug} href={`/explore/${region.slug}`} className="group relative h-96 rounded-3xl overflow-hidden border border-white/10 hover:border-blue-500/50 transition-all shadow-2xl">
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent z-10" />
                <Image
                  src={region.image}
                  alt={`${region.name} Tourism Guide - Weekend Travellers`}
                  fill
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
                <div className="absolute bottom-0 left-0 p-8 z-20">
                  <h3 className="text-3xl font-black text-white italic tracking-tighter mb-2">{region.name}</h3>
                  <p className="text-slate-300 text-sm mb-4 line-clamp-3">{region.description}</p>
                  <Button className="bg-white text-slate-950 rounded-full font-bold px-6 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                    Explore Guide
                  </Button>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How Our AI Travel Engine Works - High-Value Content Section */}
      <section className="py-24 px-6 relative z-20 border-t border-white/5 bg-slate-900/10">
        <div className="max-w-5xl mx-auto text-left bg-slate-900/40 border border-slate-800 rounded-3xl p-8 md:p-12 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6 tracking-tight flex items-center gap-3">
              <span className="w-8 h-1 bg-blue-500 rounded-full"></span>
              How Our Weekend Planning System Works
            </h2>
            <div className="space-y-6 text-slate-300 leading-relaxed text-lg">
              <p>
                Planning a short getaway shouldn&apos;t take longer than the trip itself. At <strong>Weekend Travellers</strong>, we combine structured destination reference guides, practical budget and distance calculators, and AI-assisted itinerary drafting to help you organize a 2-to-4 day trip cleanly.
              </p>
              <div className="grid md:grid-cols-2 gap-8 my-8">
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-blue-400">1. Structured Destination Data</h3>
                  <p className="text-sm">
                    Our destination guides organize key logistics in one place—best seasons to visit, air/rail/road connections, suitability for families, couples, or solo travelers, and indicative daily budget ranges—alongside live weather forecasts from Open-Meteo.
                  </p>
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-purple-400">2. The &ldquo;Weekend-First&rdquo; Approach</h3>
                  <p className="text-sm">
                    Unlike long-haul vacation planners, our routes are built around 48-to-96 hour windows. We group nearby sights by neighborhood and realistic transit times so you spend less time commuting and more time exploring.
                  </p>
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-pink-400">3. AI-Assisted Customization</h3>
                  <p className="text-sm">
                    When you enter a starting city, budget, or travel style in Search or AI Chat, our planner drafts a tailored day-by-day schedule. Because AI outputs and cost figures are planning estimates, we clearly label them and recommend checking live fares and timings before booking.
                  </p>
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-indigo-400">4. Editorial Transparency</h3>
                  <p className="text-sm">
                    Curated guides and travel articles are reviewed against official tourism and transit references, and every page links to our <Link href="/editorial-policy" className="text-blue-400 hover:underline">Editorial Policy</Link>, <Link href="/authors" className="text-blue-400 hover:underline">Authors</Link>, and <Link href="/corrections-policy" className="text-blue-400 hover:underline">Corrections Policy</Link>.
                  </p>
                </div>
              </div>
              <p>
                Use our interactive planner to draft a route, estimate costs with our free <Link href="/tools" className="text-blue-400 hover:underline">Travel Tools</Link>, and verify local details with official links before you head out.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works - Text Rich Section for SEO */}
      <section className="py-24 px-6 relative z-20 border-t border-white/5 bg-slate-950">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-4xl md:text-5xl font-black italic tracking-tighter text-white mb-8 uppercase">How It Works</h2>
              <div className="space-y-8">
                <div className="flex gap-6">
                  <div className="w-12 h-12 rounded-2xl bg-blue-600/20 flex items-center justify-center shrink-0 border border-blue-500/20">
                    <span className="text-xl font-black text-blue-400 font-cursive italic">01</span>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">Define Your Weekend</h3>
                    <p className="text-slate-400 leading-relaxed">
                      Simply enter your destination or a general region you&apos;d like to explore. Our AI analyzes your starting point to suggest local gems within a 2-4 day travel radius. Whether it&apos;s a quick mountain escape or a coastal retreat, we find the perfect spot based on seasonal trends and travel logistics.
                    </p>
                  </div>
                </div>
                <div className="flex gap-6">
                  <div className="w-12 h-12 rounded-2xl bg-purple-600/20 flex items-center justify-center shrink-0 border border-purple-500/20">
                    <span className="text-xl font-black text-purple-400 font-cursive italic">02</span>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">Draft Your Itinerary</h3>
                    <p className="text-slate-400 leading-relaxed">
                      Our AI-assisted planner builds a day-by-day schedule tailored to your trip length, with neighborhood pacing, local food ideas, and interactive map pins.
                    </p>
                  </div>
                </div>
                <div className="flex gap-6">
                  <div className="w-12 h-12 rounded-2xl bg-pink-600/20 flex items-center justify-center shrink-0 border border-pink-500/20">
                    <span className="text-xl font-black text-pink-400 font-cursive italic">03</span>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">Customize & Book</h3>
                    <p className="text-slate-400 leading-relaxed">
                      Refine your plan using our interactive chat—request more adventure, better budget options, or family-friendly activities. Once satisfied, save your trip to your profile or use our integrated booking tools to secure the best-rated hotels and travel connections for your selected dates.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-gradient-to-br from-blue-600/10 to-purple-600/10 p-1 rounded-[3rem] border border-white/10 shadow-2xl">
              <div className="bg-slate-900/60 backdrop-blur-3xl p-10 rounded-[2.8rem] space-y-8">
                <h3 className="text-3xl font-black italic tracking-tighter text-white uppercase">Why Choose Weekend Travellers?</h3>
                <p className="text-slate-300 leading-relaxed italic">
                  &quot;Planning a 48-hour break shouldn&apos;t take more time than the trip itself. We combine structured destination reference guides with practical budget and distance tools so you can decide where to go—and what it realistically costs—in minutes.&quot;
                </p>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <div className="text-2xl font-black text-blue-400">68+</div>
                    <div className="text-xs uppercase tracking-widest font-bold text-slate-500">Destination Guides</div>
                  </div>
                  <div className="space-y-2">
                    <div className="text-2xl font-black text-purple-400">2–4 Days</div>
                    <div className="text-xs uppercase tracking-widest font-bold text-slate-500">Weekend Focus</div>
                  </div>
                  <div className="space-y-2">
                    <div className="text-2xl font-black text-pink-400">Free Tools</div>
                    <div className="text-xs uppercase tracking-widest font-bold text-slate-500">Budget &amp; Distance</div>
                  </div>
                  <div className="space-y-2">
                    <div className="text-2xl font-black text-green-400">Transparent</div>
                    <div className="text-xs uppercase tracking-widest font-bold text-slate-500">Estimates &amp; Sources</div>
                  </div>
                </div>
                <div className="pt-2 flex flex-wrap gap-3">
                  <Link href="/tools" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors">
                    Open Budget &amp; Distance Tools
                  </Link>
                  <Link href="/editorial-policy" className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-bold transition-colors">
                    Read Editorial Policy
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Android App Download Section */}
      <section id="android-app" className="py-20 px-6 relative z-20 border-t border-white/5 bg-gradient-to-b from-slate-950 to-slate-900/60">
        <div className="max-w-6xl mx-auto">
          <div className="rounded-[2.5rem] bg-gradient-to-br from-blue-950/60 via-slate-900/90 to-emerald-950/40 border border-blue-500/20 p-8 md:p-14 shadow-2xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                <Smartphone className="w-3.5 h-3.5" /> Official Android App
              </div>
              <h2 className="text-3xl md:text-5xl font-black tracking-tight text-white leading-tight">
                Plan &amp; Access Trips Offline on <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">Android</span>
              </h2>
              <p className="text-slate-300 text-base md:text-lg leading-relaxed max-w-2xl">
                Download the Weekend Travellers Android app to discover nearby getaways from your starting city, view interactive maps, and keep your saved weekend itineraries accessible even in low-network hill stations.
              </p>
              <ul className="grid sm:grid-cols-2 gap-3 text-sm text-slate-300">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Offline saved trips &amp; guides</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Starting-city distance sorting</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Google (Gmail) &amp; Email sync</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Free 2–4 day itinerary builder</span>
                </li>
              </ul>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a
                  href="https://play.google.com/store/apps/details?id=com.weekendtravellers"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 px-6 py-3.5 rounded-2xl bg-white text-slate-950 hover:bg-slate-100 font-bold text-sm shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true">
                    <path fill="#4285F4" d="M3.61 1.814L13.793 12 3.61 22.186a1.77 1.77 0 0 1-.61-1.35V3.164c0-.525.228-1.015.61-1.35z" />
                    <path fill="#34A853" d="M17.203 8.59L13.793 12l3.41 3.41 3.854-2.188c.69-.392.69-1.392 0-1.784L17.203 8.59z" />
                    <path fill="#FBBC05" d="M3.61 22.186L13.793 12l3.41 3.41-12.14 6.893c-.526.298-1.124.222-1.453-.117z" />
                    <path fill="#EA4335" d="M17.203 8.59L5.063 1.697c-.329-.339-.927-.415-1.453-.117L13.793 12l3.41-3.41z" />
                  </svg>
                  <span className="text-left leading-tight">
                    <span className="block text-[10px] uppercase tracking-wider text-slate-600 font-bold">Get it on</span>
                    <span className="block text-sm font-black">Google Play</span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-slate-600" />
                </a>
                <Link
                  href="/explore/all"
                  className="px-5 py-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-sm font-semibold transition-colors"
                >
                  Or Explore on Web
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-xs rounded-[2rem] bg-slate-950/90 border border-slate-800 p-6 space-y-5 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-blue-400">WeekendTravellers</div>
                    <div className="text-lg font-black text-white">Android App</div>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
                    <Smartphone className="w-5 h-5 text-blue-400" />
                  </div>
                </div>
                <div className="space-y-3 text-xs text-slate-300">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <span>Package</span>
                    <code className="text-blue-300 font-mono">com.weekendtravellers</code>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <span>Platform</span>
                    <span className="font-semibold text-white">Android (Google Play)</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <span>Price</span>
                    <span className="font-semibold text-emerald-400">Free</span>
                  </div>
                </div>
                <a
                  href="https://play.google.com/store/apps/details?id=com.weekendtravellers"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full text-center py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
                >
                  Open in Google Play Store
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
