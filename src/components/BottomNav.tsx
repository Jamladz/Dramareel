import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Gift, Heart, PlayCircle, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const BottomNav = () => {
  const { t } = useTranslation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-[#0a0a0a]/95 backdrop-blur-xl px-4 py-2 border-t border-white/10 flex justify-around items-center z-50 pb-[calc(env(safe-area-inset-bottom,0px)+8px)]">
      <NavItem to="/" icon={<Home size={20} />} label={t('home')} />
      <NavItem to="/tasks" icon={<Gift size={20} />} label={t('tasks', 'المهام')} />
      <NavItem to="/favorites" icon={<Heart size={20} />} label={t('favorites')} />
      <NavItem to="/history" icon={<PlayCircle size={20} />} label={t('history')} />
      <NavItem to="/profile" icon={<User size={20} />} label={t('profile')} />
    </nav>
  );
};

const NavItem = ({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      `flex flex-col items-center gap-1 transition-all duration-200 ${
        isActive ? 'text-red-500 scale-105' : 'text-white/40 hover:text-white/70'
      }`
    }
  >
    {icon}
    <span className="text-[10px] font-bold tracking-tight whitespace-nowrap">{label}</span>
  </NavLink>
);
