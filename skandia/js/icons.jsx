// ===== icons.jsx : line icons =====
const I = ({d, size=18, sw=1.9, fill='none'}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">{d}</svg>
);
const Icons = {
  home:    <I d={<><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></>}/>,
  dash:    <I d={<><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></>}/>,
  folder:  <I d={<><path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M7 13h5"/></>}/>,
  risk:    <I d={<><path d="M12 3 4 6v5c0 5 3.4 8.2 8 10 4.6-1.8 8-5 8-10V6z"/><path d="M12 8v4"/><path d="M12 15.5h.01"/></>}/>,
  table:   <I d={<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 4v16"/></>}/>,
  download:<I d={<><path d="M12 3v11"/><path d="m7.5 10 4.5 4.5L16.5 10"/><path d="M5 19.5h14"/></>}/>,
  bot:     <I d={<><rect x="5" y="8" width="14" height="11" rx="3.5"/><path d="M12 8V4.5"/><circle cx="12" cy="3" r="1.4"/><path d="M9.5 13h.01M14.5 13h.01"/><path d="M9.5 16h5"/><path d="M2.5 12v3M21.5 12v3"/></>}/>,
  doc:     <I d={<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></>}/>,
  dollar:  <I d={<><circle cx="12" cy="12" r="9"/><path d="M12 7v10M14.5 9.2c-.5-.9-1.5-1.2-2.5-1.2-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.9 2.5 2-1.1 2-2.5 2c-1 0-2-.3-2.5-1.2"/></>}/>,
  trendup: <I d={<><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></>}/>,
  shield:  <I d={<><path d="M12 3 5 6v5c0 4.6 3 7.6 7 9 4-1.4 7-4.4 7-9V6z"/><path d="m9 12 2 2 4-4"/></>}/>,
  target:  <I d={<><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></>}/>,
  cart:    <I d={<><path d="M4 4h2l2.2 11.2a1.5 1.5 0 0 0 1.5 1.2h7.6a1.5 1.5 0 0 0 1.5-1.2L21.5 8H6"/><circle cx="10" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/></>}/>,
  arrowdown:<I d={<><path d="M12 5v14"/><path d="m6 13 6 6 6-6"/></>}/>,
  refresh: <I d={<><path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 4v5h-5"/></>}/>,
  search:  <I d={<><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/></>}/>,
  filter:  <I d={<><path d="M3 5h18l-7 8v6l-4-2v-4z"/></>}/>,
  bank:    <I d={<><path d="M3 9.5 12 4l9 5.5"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 21h18"/></>}/>,
  calendar:<I d={<><rect x="3.5" y="4.5" width="17" height="16" rx="2"/><path d="M3.5 9h17M8 3v3M16 3v3"/></>}/>,
  lens:    <I d={<><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/><path d="M11 8v6M8 11h6"/></>}/>,
  menu:    <I d={<><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/></>}/>,
  x:       <I d={<><path d="M6 6l12 12M18 6 6 18"/></>}/>,
  chevR:   <I d={<><path d="M9 6l6 6-6 6"/></>}/>,
  send:    <I d={<><path d="M4 12 20 4l-6 16-3-7z"/><path d="m11 13 9-9"/></>}/>,
  spark:   <I d={<><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M18.4 5.6l-2 2M7.6 16.4l-2 2"/></>}/>,
};
window.Icons = Icons; window.I = I;
