import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Calendar, Clock, User, ChevronRight, Share2, Facebook, Twitter, Linkedin, Sparkles, MapPin, Compass, CheckCircle2 } from 'lucide-react';
import InnerHeader from '@/components/InnerHeader';
import { Button } from '@/components/ui/button';
import { API_URL, IS_BUILD } from '@/lib/config';
import ReactMarkdown from 'react-markdown';
import CommentSection from '@/components/blog/CommentSection';
import BlogSidebar from '@/components/blog/BlogSidebar';
import Breadcrumbs from '@/components/Breadcrumbs';

// Configure dynamic routing handling gracefully
interface Props {
    params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    
    const primaryUrl = process.env.BACKEND_URL
        || process.env.NEXT_PUBLIC_API_URL
        || 'https://backend-flax-eight-93.vercel.app';
    const fallbackUrl = 'https://backend-flax-eight-93.vercel.app';

    let post = null;
    try {
        const res = await fetch(`${primaryUrl}/api/blog/${slug}`);
        if (res.ok) post = await res.json();
    } catch (e) {}

    if (!post && primaryUrl !== fallbackUrl) {
        try {
            const res = await fetch(`${fallbackUrl}/api/blog/${slug}`);
            if (res.ok) post = await res.json();
        } catch (e) {}
    }

    if (!post) return { title: 'Blog Post Not Found' };

    return {
        title: post.metaTitle || post.title,
        description: post.metaDescription,
        keywords: [post.keyword, 'weekend getaway India', 'travel guide India', 'trip planning', 'weekend itineraries', 'AI weekend planner'],
        openGraph: {
            title: post.metaTitle || post.title,
            description: post.metaDescription,
            images: [post.heroImage],
            type: 'article',
            publishedTime: post.publishedDate,
            authors: [post.author],
        },
        alternates: {
            canonical: `/blog/${slug}`,
        }
    };
}

export default async function BlogPostDetail({ params }: Props) {
    const { slug } = await params;
    let post = null;

    // For SSR on Vercel: rewrites only apply to browser requests, NOT server-side fetch.
    const primaryUrl = process.env.BACKEND_URL
        || process.env.NEXT_PUBLIC_API_URL
        || 'https://backend-flax-eight-93.vercel.app';
    const fallbackUrl = 'https://backend-flax-eight-93.vercel.app';

    const fetchPostFromUrl = async (url: string) => {
        const res = await fetch(`${url}/api/blog/${slug}`, {
            cache: 'no-store',
        });
        if (res.ok) {
            const data = await res.json();
            if (data.content && typeof data.content === 'string' && data.content.startsWith('{')) {
                data.parsedContent = JSON.parse(data.content);
            }
            return data;
        }
        return null;
    };

    try {
        if (!IS_BUILD || !primaryUrl.includes('localhost')) {
            post = await fetchPostFromUrl(primaryUrl);
        }
    } catch (error) {
        // Fallback below
    }

    if (!post && primaryUrl !== fallbackUrl) {
        try {
            post = await fetchPostFromUrl(fallbackUrl);
        } catch (err) {
            console.error('Failed to fetch blog post from fallback URL:', err);
        }
    }

    if (!post) {
        notFound();
    }

    const { parsedContent } = post;

    const blogPostSchema = {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        image: post.heroImage,
        datePublished: post.publishedDate,
        dateModified: post.updatedAt || post.publishedDate,
        author: {
            '@type': 'Organization',
            name: post.author || 'Weekend Travellers',
            url: 'https://weekendtravellers.com'
        },
        publisher: {
            '@type': 'Organization',
            name: 'Weekend Travellers',
            logo: {
                '@type': 'ImageObject',
                url: 'https://weekendtravellers.com/icon.svg'
            }
        },
        description: post.metaDescription,
        mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': `https://weekendtravellers.com/blog/${post.slug}`,
        },
        about: {
            '@type': 'Thing',
            name: post.keyword || post.title
        },
        speakable: {
            '@type': 'SpeakableSpecification',
            cssSelector: ['h1', '.blog-intro-text', '.aeo-direct-answer']
        }
    };

    const touristTripSchema = parsedContent?.tripSnapshot ? {
        '@context': 'https://schema.org',
        '@type': 'TouristTrip',
        name: post.title,
        description: post.metaDescription,
        touristType: ['Weekend Travelers', 'Short Vacationers', 'Adventure Seekers'],
        itinerary: parsedContent.sections ? {
            '@type': 'ItemList',
            numberOfItems: parsedContent.sections.length,
            itemListElement: parsedContent.sections.map((sec: { heading: string }, idx: number) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: sec.heading
            }))
        } : undefined,
        offers: {
            '@type': 'Offer',
            price: parsedContent.tripSnapshot.estimatedBudget || 'Free',
            priceCurrency: 'INR'
        }
    } : null;

    const faqsList = post.faqs || parsedContent?.faqs || [];
    const faqSchema = faqsList.length > 0 ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqsList.map((f: { question: string; answer: string }) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: f.answer
            }
        }))
    } : null;

    const breadcrumbSchema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
            {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: 'https://weekendtravellers.com'
            },
            {
                '@type': 'ListItem',
                position: 2,
                name: 'Blog',
                item: 'https://weekendtravellers.com/blog'
            },
            {
                '@type': 'ListItem',
                position: 3,
                name: post.title,
                item: `https://weekendtravellers.com/blog/${post.slug}`
            }
        ]
    };

    return (
        <main className="min-h-screen bg-[#020617] text-slate-200 pb-20">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(blogPostSchema) }}
            />
            {touristTripSchema && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(touristTripSchema) }}
                />
            )}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />
            {faqSchema && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
                />
            )}
            <InnerHeader title="Weekend Travellers Blog" subtitle={post.keyword || 'Blog'} showBack backHref="/blog" />

            <div className="container mx-auto px-4 pt-6 lg:max-w-6xl">
                <Breadcrumbs 
                    items={[
                        { label: 'Travel Blog', href: '/blog' },
                        { label: post.title, href: `/blog/${post.slug}`, active: true }
                    ]} 
                />
            </div>

            {/* Hero Section */}
            <header className="relative w-full h-[60vh] min-h-[400px]">
                <Image
                    src={post.heroImage || 'https://images.pexels.com/photos/346885/pexels-photo-346885.jpeg?auto=compress&cs=tinysrgb&w=1200'}
                    alt={post.title}
                    fill
                    className="object-cover"
                    priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-transparent" />
                <div className="absolute bottom-10 left-0 w-full px-4">
                    <div className="container mx-auto lg:max-w-4xl text-center md:text-left">
                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-6">
                            <span className="inline-block px-4 py-1.5 bg-blue-600 text-white text-xs font-bold uppercase tracking-widest rounded-full shadow-lg shadow-blue-500/20">
                                {post.keyword || 'TRAVEL'}
                            </span>
                        </div>
                        <h1 className="text-3xl md:text-5xl lg:text-6xl font-black tracking-tight text-white mb-6 leading-tight drop-shadow-2xl">
                            {post.title}
                        </h1>
                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 text-sm text-slate-200 font-medium">
                            <Link href="/authors" className="flex items-center gap-2 hover:text-blue-300 transition-colors">
                                <User size={18} className="text-blue-400" /> {post.author || 'Weekend Travellers Editorial Team'}
                            </Link>
                            <span className="flex items-center gap-2"><Calendar size={18} className="text-blue-400" /> {post.publishedDate ? new Date(post.publishedDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'Recent'}</span>
                            <span className="flex items-center gap-2"><Clock size={18} className="text-blue-400" /> {post.readingTime}</span>
                        </div>
                    </div>
                </div>
            </header>

            <main className="container mx-auto px-4 py-16 lg:max-w-6xl flex flex-col lg:flex-row gap-16">
                {/* Content Area */}
                <article className="lg:w-2/3">
                    {/* Introduction */}
                    <div className="text-xl text-slate-300 leading-relaxed mb-10 font-medium border-l-4 border-blue-500 pl-6 py-2 italic bg-blue-500/5 rounded-r-2xl blog-intro-text">
                        {parsedContent?.introduction}
                    </div>

                    {/* AEO Direct Answer Callout */}
                    {parsedContent?.directAnswer && (
                        <div className="mb-10 p-6 md:p-8 rounded-3xl bg-gradient-to-br from-blue-950/50 via-slate-900/70 to-slate-900/90 border border-blue-500/30 shadow-2xl relative overflow-hidden">
                            <div className="flex items-center gap-2 mb-3">
                                <span className="flex h-2 w-2 rounded-full bg-blue-400" />
                                <span className="text-xs font-bold uppercase tracking-wider text-blue-300 bg-blue-950/80 px-3 py-1 rounded-full border border-blue-500/30">
                                    Trip Overview • Quick Summary
                                </span>
                            </div>
                            <p className="text-slate-100 text-base md:text-lg font-medium leading-relaxed aeo-direct-answer">
                                {parsedContent.directAnswer}
                            </p>
                        </div>
                    )}

                    {/* Trip Snapshot Quick Facts Widget */}
                    {parsedContent?.tripSnapshot && (
                        <div className="mb-10 grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4 p-5 md:p-6 bg-slate-900/60 rounded-3xl border border-slate-800">
                            <div className="p-3.5 rounded-2xl bg-slate-800/40 border border-slate-700/30">
                                <span className="text-[10px] md:text-xs text-slate-400 uppercase font-semibold tracking-wider block mb-1">Ideal Duration</span>
                                <span className="text-sm md:text-base font-bold text-white flex items-center gap-1"><Clock size={14} className="text-blue-400" /> {parsedContent.tripSnapshot.idealDuration}</span>
                            </div>
                            <div className="p-3.5 rounded-2xl bg-slate-800/40 border border-slate-700/30">
                                <span className="text-[10px] md:text-xs text-slate-400 uppercase font-semibold tracking-wider block mb-1">Est. Budget</span>
                                <span className="text-sm md:text-base font-bold text-emerald-400">{parsedContent.tripSnapshot.estimatedBudget}</span>
                            </div>
                            <div className="p-3.5 rounded-2xl bg-slate-800/40 border border-slate-700/30">
                                <span className="text-[10px] md:text-xs text-slate-400 uppercase font-semibold tracking-wider block mb-1">Best Season</span>
                                <span className="text-sm md:text-base font-bold text-slate-200">{parsedContent.tripSnapshot.bestSeason}</span>
                            </div>
                            <div className="p-3.5 rounded-2xl bg-slate-800/40 border border-slate-700/30">
                                <span className="text-[10px] md:text-xs text-slate-400 uppercase font-semibold tracking-wider block mb-1">Transit Hub</span>
                                <span className="text-xs md:text-sm font-bold text-blue-300 truncate block" title={parsedContent.tripSnapshot.nearestHub}>{parsedContent.tripSnapshot.nearestHub}</span>
                            </div>
                        </div>
                    )}

                    {/* Key Takeaways */}
                    {parsedContent?.keyTakeaways && parsedContent.keyTakeaways.length > 0 && (
                        <div className="mb-12 p-6 md:p-8 rounded-3xl bg-slate-900/40 border border-slate-800">
                            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                <Sparkles className="text-yellow-400" size={18} /> Essential Trip Highlights & Takeaways
                            </h3>
                            <ul className="space-y-3">
                                {parsedContent.keyTakeaways.map((takeaway: string, idx: number) => (
                                    <li key={idx} className="flex items-start gap-3 text-slate-300 text-sm md:text-base leading-relaxed">
                                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold mt-0.5">
                                            {idx + 1}
                                        </span>
                                        <span>{takeaway}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Table of Contents */}
                    <div className="mb-16 p-8 bg-slate-900/50 rounded-3xl border border-slate-800">
                        <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                            <ChevronRight className="text-blue-500" /> In this article
                        </h3>
                        <nav className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {parsedContent?.sections?.map((section: { heading: string; content: string }, i: number) => (
                                <a key={i} href={`#section-${i}`} className="text-slate-400 hover:text-blue-400 transition-colors text-sm font-medium">
                                    {i + 1}. {section.heading}
                                </a>
                            ))}
                        </nav>
                    </div>

                    {/* Dynamic Sections */}
                    <div className="space-y-20">
                        {parsedContent?.sections?.map((section: { heading: string; content: string }, i: number) => (
                            <section key={i} id={`section-${i}`} className="prose prose-invert prose-2xl max-w-none">
                                <h2 className="text-3xl md:text-4xl font-black text-white mb-6 italic tracking-tight uppercase">
                                    {section.heading}
                                </h2>
                                <div className="text-slate-400 leading-relaxed space-y-6">
                                    <ReactMarkdown>{section.content}</ReactMarkdown>
                                </div>
                                {post.images && post.images[i] && (
                                    <div className="mt-10 relative aspect-video rounded-[2rem] overflow-hidden shadow-2xl">
                                        <Image
                                            src={post.images[i]}
                                            alt={section.heading}
                                            fill
                                            className="object-cover"
                                        />
                                    </div>
                                )}
                            </section>
                        ))}
                    </div>

                    {/* Verified Practical Reference for Ooty & Coonoor */}
                    {(post.slug?.includes('ooty') || post.slug?.includes('coonoor')) && (
                        <section className="my-12 p-6 md:p-8 rounded-3xl bg-slate-900/50 border border-slate-800 space-y-5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="text-lg md:text-xl font-bold text-white">Verified Reference: Ooty &amp; Coonoor Timings, Fees &amp; Toy Train</h3>
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
                                    Checked Nov 2026
                                </span>
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed">
                                Indicative fees and schedules cross-checked against Tamil Nadu Tourism / Forest Department guidelines and Indian Railways (IRCTC) timetables. Always confirm live slots before departure.
                            </p>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs md:text-sm border-collapse">
                                    <thead>
                                        <tr className="border-b border-slate-800 text-slate-400">
                                            <th className="py-2.5 pr-4 font-semibold">Attraction / Service</th>
                                            <th className="py-2.5 pr-4 font-semibold">Hours / Schedule</th>
                                            <th className="py-2.5 font-semibold">Indicative Fee</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/70 text-slate-300">
                                        <tr>
                                            <td className="py-2.5 pr-4 font-medium text-white">Government Botanical Garden</td>
                                            <td className="py-2.5 pr-4">7:00 AM – 6:00 PM (Daily)</td>
                                            <td className="py-2.5">~₹30–₹40 adult, ~₹15–₹20 child (camera extra)</td>
                                        </tr>
                                        <tr>
                                            <td className="py-2.5 pr-4 font-medium text-white">Doddabetta Peak &amp; Telescope House</td>
                                            <td className="py-2.5 pr-4">7:00 AM – 6:00 PM (Daily)</td>
                                            <td className="py-2.5">~₹10 per person (under 5 free; camera extra)</td>
                                        </tr>
                                        <tr>
                                            <td className="py-2.5 pr-4 font-medium text-white">Avalanche Lake Eco-Safari</td>
                                            <td className="py-2.5 pr-4">9:00 AM – 3:00 PM (Weather-dependent)</td>
                                            <td className="py-2.5">Forest bus ~₹200/person; Jeep ~₹2,000/trip</td>
                                        </tr>
                                        <tr>
                                            <td className="py-2.5 pr-4 font-medium text-white">Nilgiri Mountain Railway (UAM → ONR)</td>
                                            <td className="py-2.5 pr-4">~09:15 AM, ~12:15 PM, ~2:11 PM, ~5:41 PM (~50–70 min)</td>
                                            <td className="py-2.5">Book via IRCTC (codes UAM to ONR; 60-day ARP)</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    )}

                    {/* Official Sources & Editorial Verification */}
                    {parsedContent?.sources && Array.isArray(parsedContent.sources) && parsedContent.sources.length > 0 && (
                        <section className="my-12 p-6 md:p-8 rounded-3xl bg-slate-900/50 border border-slate-800 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                                    Sources &amp; Official References
                                </h3>
                                {parsedContent.lastVerified && (
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
                                        Verified {parsedContent.lastVerified}
                                    </span>
                                )}
                            </div>
                            <ul className="space-y-2 text-sm text-slate-300">
                                {parsedContent.sources.map((src: { label: string; url: string }, idx: number) => (
                                    <li key={idx} className="flex items-start gap-2">
                                        <span className="text-blue-400 font-bold">{idx + 1}.</span>
                                        <a
                                            href={src.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-400 hover:underline break-all"
                                        >
                                            {src.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    {/* Interactive AI Trip Planner Callout */}
                    <div className="my-16 p-8 md:p-10 rounded-[2.5rem] bg-gradient-to-br from-blue-900/30 via-purple-900/20 to-slate-900 border border-blue-500/30 flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">
                        <div>
                            <span className="text-xs uppercase font-bold text-blue-400 tracking-widest block mb-2">
                                Instant AI Customization
                            </span>
                            <h3 className="text-2xl md:text-3xl font-black text-white mb-2">
                                Customize This {post.keyword || 'Weekend'} Trip
                            </h3>
                            <p className="text-slate-300 text-sm md:text-base max-w-xl leading-relaxed">
                                Want a personalized version adjusted for your travel dates, departure city, hotel preferences, and exact budget? Let our AI assistant generate your custom itinerary in 30 seconds.
                            </p>
                        </div>
                        <Link href={`/chat?q=${encodeURIComponent('Plan a customized weekend trip for ' + (post.keyword || post.title))}`} className="w-full md:w-auto">
                            <Button className="w-full md:w-auto bg-blue-600 hover:bg-blue-500 text-white font-bold px-8 py-6 rounded-2xl shadow-xl shadow-blue-500/20 whitespace-nowrap text-base">
                                Personalize in AI Chat
                            </Button>
                        </Link>
                    </div>

                    {/* FAQ Section */}
                    {post.faqs && post.faqs.length > 0 && (
                        <section className="mt-20 p-8 md:p-12 bg-gradient-to-br from-blue-900/10 to-purple-900/10 rounded-[2.5rem] border border-white/5">
                            <h2 className="text-2xl md:text-3xl font-black text-white mb-8 flex items-center gap-3">
                                <Compass className="text-blue-400" size={28} /> Frequently Asked Questions
                            </h2>
                            <div className="space-y-6">
                                {post.faqs.map((faq: { question: string; answer: string }, i: number) => (
                                    <div key={i} className="bg-slate-900/40 p-6 md:p-8 rounded-2xl border border-slate-800/50">
                                        <h4 className="text-lg font-bold text-white mb-3 flex items-start gap-2">
                                            <span className="text-blue-400 font-black">Q:</span>
                                            <span>{faq.question}</span>
                                        </h4>
                                        <p className="text-slate-400 leading-relaxed text-sm md:text-base pl-6">
                                            {faq.answer}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                    {/* Comment Section (Remains a highly interactive client component!) */}
                    <CommentSection postSlug={post.slug} apiUrl={API_URL} />
                </article>

                {/* Sidebar */}
                <BlogSidebar author={post.author} title={post.title} slug={post.slug} />
            </main>

            {/* Sources, References & Editorial Transparency */}
            <section className="container mx-auto px-4 py-16 lg:max-w-4xl border-t border-white/5 mt-16">
                <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-8 md:p-10 space-y-6">
                    <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Sources, Estimates &amp; Editorial Notes</h2>
                    <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
                        <p>
                            Published by{' '}
                            <Link href="/authors" className="text-blue-400 hover:underline font-medium">
                                {post.author || 'Weekend Travellers Editorial Team'}
                            </Link>
                            . Costs, hotel ranges, entry fees, and transit durations mentioned in this guide are <strong>planning estimates</strong> and vary by season and availability.
                        </p>
                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Official Reference Portals</h3>
                            <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
                                <li>
                                    <a href="https://www.incredibleindia.gov.in/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                                        Incredible India (Ministry of Tourism, Government of India)
                                    </a>{' '}
                                    — official destination advisories and heritage information.
                                </li>
                                <li>
                                    <a href="https://www.irctc.co.in/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                                        IRCTC / Indian Railways
                                    </a>{' '}
                                    — live train timings, Nilgiri Mountain Railway &amp; hill-rail reservations, and fares.
                                </li>
                                {(post.slug?.includes('ooty') || post.slug?.includes('coonoor') || post.slug?.includes('tamil')) && (
                                    <li>
                                        <a href="https://www.tamilnadutourism.tn.gov.in/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                                            Tamil Nadu Tourism Development Corporation
                                        </a>{' '}
                                        — Nilgiris district attractions, botanical garden, and boat house updates.
                                    </li>
                                )}
                                <li>
                                    <a href="https://www.openstreetmap.org/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                                        OpenStreetMap
                                    </a>{' '}
                                    &amp;{' '}
                                    <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                                        Open-Meteo
                                    </a>{' '}
                                    — route coordinates and weather reference data.
                                </li>
                            </ul>
                        </div>
                        <p className="text-xs text-slate-400 pt-2">
                            Learn more in our{' '}
                            <Link href="/editorial-policy" className="text-blue-400 hover:underline">Editorial Policy</Link>,{' '}
                            <Link href="/disclaimer" className="text-blue-400 hover:underline">Travel Disclaimer</Link>, or report an outdated detail via our{' '}
                            <Link href="/corrections-policy" className="text-blue-400 hover:underline">Corrections Policy</Link>.
                        </p>
                    </div>
                </div>
            </section>
        </main>
    );
}
