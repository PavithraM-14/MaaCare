/**
 * MaaCare Landing Page
 * Public-facing homepage explaining the platform.
 */
import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Heart, MessageSquare, Activity, Bell, Globe, Users,
  ChevronRight, Shield, Smartphone, BarChart2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';

const FEATURES = [
  {
    icon: <MessageSquare size={22} />,
    title: 'WhatsApp AI Chatbot',
    desc: 'Mothers receive empathetic, healthcare-safe guidance via WhatsApp in Hindi or English — no app download needed.',
  },
  {
    icon: <Activity size={22} />,
    title: 'PPD Risk Scoring',
    desc: 'Conversational AI detects postpartum depression indicators in real time and generates risk scores (LOW / WATCH / HIGH).',
  },
  {
    icon: <Bell size={22} />,
    title: 'Real-Time Alerts',
    desc: 'ASHA workers receive instant alerts when a mother shows HIGH or CRITICAL risk — zero delay in intervention.',
  },
  {
    icon: <Globe size={22} />,
    title: 'Multilingual Support',
    desc: 'Conversations in Hindi, English, and other Indian languages — accessible for rural mothers with low digital literacy.',
  },
  {
    icon: <BarChart2 size={22} />,
    title: 'Dashboard Analytics',
    desc: 'ASHA workers track all assigned mothers, visualize PPD trends, and monitor conversation history in one place.',
  },
  {
    icon: <Smartphone size={22} />,
    title: 'Voice Note Ready',
    desc: 'Architecture prepared for AssemblyAI voice transcription — enabling voice messages from mothers with low literacy.',
  },
];

const STATS = [
  { value: '500M+', label: 'Rural mothers in India' },
  { value: '1M+', label: 'ASHA workers nationwide' },
  { value: '1 in 5', label: 'Mothers affected by PPD' },
  { value: '72%', label: 'Cases go undetected' },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/90 backdrop-blur-sm border-b border-border">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Heart size={16} className="text-primary-foreground" fill="white" />
            </div>
            <span className="font-bold text-foreground text-lg">MaaCare</span>
          </div>
          <Button
            size="sm"
            onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
          >
            {isAuthenticated ? 'Go to Dashboard' : 'ASHA Login'}
            <ChevronRight size={14} className="ml-1" />
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 py-16 md:py-24 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
          <Shield size={12} />
          AI-Powered Maternal Healthcare
        </div>
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-5 text-balance">
          Detecting{' '}
          <span className="gradient-text">Postpartum Depression</span>{' '}
          Before It's Too Late
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8 text-pretty">
          MaaCare empowers ASHA workers with AI to detect PPD early in rural Indian mothers — through
          conversational WhatsApp check-ins, real-time risk scoring, and instant alerts.
        </p>
        <div className="flex flex-col md:flex-row gap-3 justify-center">
          <Button
            size="lg"
            onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
            className="gap-2"
          >
            <Users size={18} />
            {isAuthenticated ? 'Open Dashboard' : 'ASHA Worker Login'}
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => navigate('/chat')}
            className="gap-2"
          >
            <MessageSquare size={18} />
            Try AI Chat Demo
          </Button>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-primary py-10">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-6">
          {STATS.map((stat) => (
            <div key={stat.value} className="text-center">
              <p className="text-3xl md:text-4xl font-bold text-primary-foreground text-balance">{stat.value}</p>
              <p className="text-primary-foreground/70 text-sm mt-1 text-pretty">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-foreground mb-3 text-balance">
            Everything ASHA Workers Need
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto text-pretty">
            A complete platform from WhatsApp conversations to dashboard monitoring.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => (
            <Card key={f.title} className="border border-border h-full card-hover">
              <CardContent className="p-5 flex flex-col h-full">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-4 shrink-0">
                  {f.icon}
                </div>
                <h3 className="font-semibold text-foreground mb-2 text-balance">{f.title}</h3>
                <p className="text-sm text-muted-foreground text-pretty flex-1">{f.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-card border-y border-border py-16">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-foreground mb-3 text-balance">How MaaCare Works</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Mother Messages', desc: 'Sends WhatsApp to MaaCare number in Hindi or English' },
              { step: '02', title: 'AI Responds', desc: 'Gemini AI provides empathetic, culturally-safe healthcare guidance' },
              { step: '03', title: 'Risk Analysis', desc: 'PPD keywords detected, score computed (0–10), risk level assigned' },
              { step: '04', title: 'ASHA Alerted', desc: 'If HIGH/CRITICAL risk → instant alert in ASHA dashboard' },
            ].map((step, i) => (
              <div key={i} className="text-center">
                <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground font-bold text-lg flex items-center justify-center mx-auto mb-3">
                  {step.step}
                </div>
                <h3 className="font-semibold text-foreground mb-2 text-balance">{step.title}</h3>
                <p className="text-sm text-muted-foreground text-pretty">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-4 py-16 text-center">
        <h2 className="text-3xl font-bold text-foreground mb-4 text-balance">
          Ready to help rural mothers today?
        </h2>
        <p className="text-muted-foreground mb-8 max-w-lg mx-auto text-pretty">
          Log in with your ASHA worker credentials to access the dashboard and start monitoring your assigned mothers.
        </p>
        <Button
          size="lg"
          onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
          className="gap-2"
        >
          <Heart size={18} fill="white" />
          {isAuthenticated ? 'Open Dashboard' : 'ASHA Worker Login'}
        </Button>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        <div className="flex items-center justify-center gap-1.5 mb-1">
          <Heart size={12} className="text-primary" fill="currentColor" />
          <span className="font-medium text-foreground">MaaCare</span>
        </div>
        <p>AI-powered maternal healthcare platform for rural India · Built for ASHA workers and mothers 🇮🇳</p>
      </footer>
    </div>
  );
}
