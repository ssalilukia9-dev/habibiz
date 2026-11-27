import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart3, 
  ChevronRight, 
  ArrowLeft, 
  ShieldCheck, 
  TrendingUp, 
  Scale, 
  Globe,
  Wallet,
  Zap,
  Info,
  Ban,
  Dices,
  EyeOff,
  Leaf,
  Coins,
  Crown,
  Lock
} from 'lucide-react';
import ZakatCalculator from './ZakatCalculator';

type Section = 'overview' | 'zakat' | 'investment' | 'halal-standards' | 'banking';

interface IslamicFinanceViewProps {
  isPremium?: boolean;
  onShowPremium?: () => void;
}

export default function IslamicFinanceView({ isPremium = false, onShowPremium }: IslamicFinanceViewProps) {
  const [activeSection, setActiveSection] = useState<Section>('overview');

  const financeGuides = [
    {
      id: 'zakat',
      title: 'Zakat Hub',
      description: 'Calculate and understand the 2.5% obligatory wealth purification.',
      icon: Wallet,
      color: 'bg-brand-primary',
      isVip: false
    },
    {
      id: 'investment',
      title: 'Halal Investing',
      description: 'Guidelines on Shariah-compliant stocks, sukuk, and real estate.',
      icon: TrendingUp,
      color: 'bg-blue-500',
      isVip: true
    },
    {
      id: 'halal-standards',
      title: 'Purity Standards',
      description: 'Understanding Riba (Interest), Gharar (Uncertainty), and Maysir (Gambling).',
      icon: ShieldCheck,
      color: 'bg-emerald-500',
      isVip: false
    },
    {
      id: 'banking',
      title: 'Islamic Banking',
      description: 'Principles of Mudarabah, Musharakah, and Murabahah.',
      icon: Scale,
      color: 'bg-amber-500',
      isVip: true
    }
  ];

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header logic */}
      <div className="flex items-center justify-between border-b border-white/10 pb-6">
        <div className="flex items-center gap-4">
          {activeSection !== 'overview' && (
            <button 
              onClick={() => setActiveSection('overview')}
              className="w-11 h-11 text-white rounded-xl flex items-center justify-center hover:bg-white/5 transition-all cursor-pointer"
            >
              <ArrowLeft size={22} />
            </button>
          )}
          <div>
            <h2 className="text-3xl font-black text-white tracking-tight uppercase">
              {activeSection === 'overview' ? 'Islamic Finance' : activeSection.replace('-', ' ')}
            </h2>
            <p className="text-slate-400 font-medium text-sm">Managing wealth with spiritual integrity</p>
          </div>
        </div>
      </div>

      {/* Open Hairline-Divided Principles Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-b border-white/10 pb-8 lg:divide-x lg:divide-white/10">
        {[
          { label: 'Halal (Permissible)', icon: ShieldCheck, color: 'text-emerald-400', desc: 'Ethical assets only' },
          { label: 'Riba-Free', icon: Ban, color: 'text-red-400', desc: 'No interest exploitation' },
          { label: 'Asset-Backed', icon: Coins, color: 'text-amber-400', desc: 'Real tangible value' },
          { label: 'Social Justice', icon: Scale, color: 'text-blue-400', desc: 'Circulation of wealth' }
        ].map((p, i) => (
          <div key={i} className="lg:px-5 first:lg:pl-0 last:lg:pr-0 flex items-center gap-3.5 group">
            <p.icon size={24} className={`${p.color} shrink-0`} />
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-white group-hover:text-brand-primary transition-colors block">{p.label}</span>
              <p className="text-[11px] text-slate-400 font-medium">{p.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeSection === 'overview' ? (
          <motion.div 
            key="overview"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="space-y-10"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 border-b border-white/10">
              {financeGuides.map((guide) => (
                <button
                  key={guide.id}
                  onClick={() => {
                    if (guide.isVip && !isPremium) {
                      if (onShowPremium) onShowPremium();
                      else setActiveSection(guide.id as Section);
                    } else {
                      setActiveSection(guide.id as Section);
                    }
                  }}
                  className="group py-8 border-b border-white/10 text-left flex flex-col justify-between gap-6 cursor-pointer hover:border-brand-primary/50 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <guide.icon size={28} className="text-brand-primary" />
                      {guide.isVip && (
                        <span className="text-amber-400 text-[10px] font-black uppercase flex items-center gap-1">
                          {!isPremium ? <Lock size={11} /> : <Crown size={11} />} VIP ELITE
                        </span>
                      )}
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-xl font-black text-white uppercase tracking-tight group-hover:text-brand-primary transition-colors">{guide.title}</h3>
                      <p className="text-slate-300 font-medium text-sm leading-relaxed max-w-md">{guide.description}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 text-brand-primary font-black text-[10px] uppercase tracking-widest group-hover:gap-3 transition-all">
                    {guide.isVip && !isPremium ? 'Unlock with Elite Pass' : 'Open Module'} <ChevronRight size={14} />
                  </div>
                </button>
              ))}
            </div>

            {/* Open Market Tip Strip */}
            <div className="py-6 flex flex-col md:flex-row items-center justify-between gap-6">
               <div className="flex items-center gap-5">
                  <Globe size={34} className="text-brand-primary shrink-0" />
                  <div className="space-y-1 text-center md:text-left">
                    <h4 className="text-xl font-black text-white leading-tight uppercase italic">Ethical Wealth Creation</h4>
                    <p className="text-slate-300 font-medium text-sm leading-relaxed max-w-2xl">
                      Islamic finance is built on risk-sharing and asset-backed transactions. No debt-traps, no interest exploitation, only ethical growth.
                    </p>
                  </div>
               </div>
               <button 
                onClick={() => onShowPremium?.()}
                className="bg-brand-primary text-brand-depth px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest hover:brightness-110 transition-all cursor-pointer shrink-0"
               >
                  Sanctuary Elite
               </button>
            </div>
          </motion.div>
        ) : (activeSection === 'investment' || activeSection === 'banking') && !isPremium ? (
          <motion.div
            key="vip-lock"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="py-12 border-y border-amber-500/20 text-center max-w-2xl mx-auto space-y-6"
          >
            <Lock size={34} className="text-amber-400 mx-auto" />
            <div className="space-y-2">
              <span className="text-amber-400 text-[10px] font-black uppercase tracking-widest block">
                Sanctuary Elite Exclusive
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-white italic">
                {activeSection === 'investment' ? 'Halal Wealth & Portfolio Engine' : 'Islamic Banking Masterclass'}
              </h3>
              <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                Unlock full institutional-grade Shariah screening, Sukuk yields analyzer, and personal Islamic wealth ledgers with Sanctuary Elite membership.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button
                onClick={() => setActiveSection('overview')}
                className="px-6 py-3 text-slate-300 hover:text-white font-bold text-xs cursor-pointer transition-all"
              >
                Back to Overview
              </button>
              <button
                onClick={() => onShowPremium?.()}
                className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-brand-depth font-black text-xs uppercase tracking-widest hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                Upgrade to Sanctuary Elite
              </button>
            </div>
          </motion.div>
        ) : activeSection === 'zakat' ? (
          <motion.div
            key="zakat"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
              <div className="lg:col-span-2">
                <ZakatCalculator />
              </div>
              <div className="space-y-8 lg:border-l lg:border-white/10 lg:pl-8">
                <div className="space-y-3 border-b border-white/10 pb-6">
                  <Leaf size={24} className="text-emerald-400" />
                  <h4 className="text-lg font-black text-white uppercase tracking-tight">Wealth Purification</h4>
                  <p className="text-sm text-slate-300 leading-relaxed font-medium">
                    Zakat is not just a tax—it is an act of worship that purifies your wealth and distributes grace to those in need.
                  </p>
                </div>
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Eligible Assets</h4>
                  <ul className="space-y-3">
                    {[
                      { label: 'Gold & Silver', icon: Coins },
                      { label: 'Cash & Savings', icon: Wallet },
                      { label: 'Business Goods', icon: Globe },
                      { label: 'Stocks/Shares', icon: BarChart3 }
                    ].map((item, id) => (
                      <li key={id} className="flex items-center gap-3 text-sm font-bold text-white">
                        <item.icon size={15} className="text-brand-primary" />
                        {item.label}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
             key="coming-soon"
             initial={{ opacity: 0 }}
             animate={{ opacity: 1 }}
             className="py-8 space-y-10"
          >
             <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-5">
                   <div className="flex items-center gap-3">
                      <span className="text-brand-primary italic font-black text-xl">؟</span>
                      <h3 className="text-xl font-black text-white uppercase tracking-tight">Core Financial Ethics</h3>
                   </div>
                   <div className="divide-y divide-white/10 border-t border-white/10">
                      {[
                        { title: 'No Riba', desc: 'Prohibition of usury and interest-based lending.', icon: Ban, color: 'text-red-400' },
                        { title: 'No Gharar', desc: 'Elimination of deceptive schemes and excessive risk.', icon: EyeOff, color: 'text-amber-400' },
                        { title: 'No Maysir', desc: 'Total rejection of gambling and game-of-chance profiting.', icon: Dices, color: 'text-purple-400' },
                        { title: 'Wealth Sharing', desc: 'Mandatory circulation of capital through social contracts.', icon: Scale, color: 'text-emerald-400' }
                      ].map((item, idx) => (
                        <div key={idx} className="flex items-start gap-4 py-4">
                           <item.icon size={20} className={`${item.color} shrink-0 mt-0.5`} />
                           <div className="space-y-1">
                              <h4 className="text-sm font-black text-white uppercase tracking-tight">{item.title}</h4>
                              <p className="text-xs text-slate-400 font-medium leading-relaxed">{item.desc}</p>
                           </div>
                        </div>
                      ))}
                   </div>
                </div>

                <div className="flex flex-col items-center justify-center text-center space-y-5 md:border-l md:border-white/10 md:pl-10">
                   <Zap size={32} className="text-brand-primary" />
                   <div className="space-y-2">
                      <h3 className="text-2xl font-black text-white uppercase tracking-tight">Financial Expansion</h3>
                      <p className="text-slate-400 font-medium text-sm leading-relaxed">
                        We are currently building deep-dive guides for <b>{activeSection.replace('-', ' ')}</b>. 
                        Our experts are ensuring all datasets reflect classical Fiqh and modern economic realities.
                      </p>
                   </div>
                   <button 
                     onClick={() => setActiveSection('overview')}
                     className="bg-brand-primary text-brand-depth px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                   >
                      Back to Sanctuary
                   </button>
                </div>
             </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
