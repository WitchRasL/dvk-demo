import { onPageScroll, pageViewport } from '../../core/layout/page-scroll.js';
import { useLayoutEffect, useRef } from 'react';
import { useSelect } from 'downshift';
import { Check, ChevronDown } from 'lucide-react';
import './catalog-select.css';

export default function CatalogSelect({ label, icon: Icon, options, value, onChange, alignEnd }) {
  const fieldRef = useRef(null);
  const menuRef = useRef(null);
  const selectedItem = options.find(option => option.value === value) ?? options[0];
  const { isOpen, highlightedIndex, getLabelProps, getToggleButtonProps, getMenuProps, getItemProps } = useSelect({
    items: options,
    itemToString: item => item?.label ?? '',
    selectedItem,
    onSelectedItemChange: ({ selectedItem: next }) => { if (next) onChange(next.value); },
    stateReducer: (state, { type, changes }) => type === useSelect.stateChangeTypes.ToggleButtonBlur
      ? { ...changes, selectedItem: state.selectedItem }
      : changes,
  });

  useLayoutEffect(() => {
    if (!isOpen) return;
    const field = fieldRef.current;
    const menu = menuRef.current;
    const header = field.closest('[data-variant]')?.querySelector('.sr-header');
    function placeMenu() {
      const rect = field.getBoundingClientRect();
      const above = rect.top - Math.max(0, header?.getBoundingClientRect().bottom ?? 0) - 12;
      const below = pageViewport().clientHeight - rect.bottom - 12;
      const openAbove = below < menu.scrollHeight + 2 && above > below;
      menu.dataset.side = openAbove ? 'top' : 'bottom';
      menu.style.setProperty('--menu-room', Math.max(0, openAbove ? above : below) + 'px');
    }
    placeMenu();
    window.addEventListener('resize', placeMenu);
    const stopScroll = onPageScroll(placeMenu);
    return () => {
      window.removeEventListener('resize', placeMenu);
      stopScroll();
    };
  }, [isOpen]);

  return <div className="sr-catalog-select" ref={fieldRef} data-align={alignEnd ? 'end' : 'start'}>
    <label {...getLabelProps()}>{label}</label>
    <button className="sr-catalog-select__trigger" type="button" {...getToggleButtonProps()}>
      <Icon className="sr-catalog-select__icon" size={17} aria-hidden="true" />
      <span>{selectedItem.label}</span>
      <ChevronDown className="sr-catalog-select__chevron" size={16} aria-hidden="true" />
    </button>
    <ul className="sr-catalog-select__menu" {...getMenuProps({ ref: menuRef })} aria-hidden={!isOpen} inert={!isOpen}>
      {options.map((item, index) => <li key={item.value} {...getItemProps({ item, index })}
        data-highlighted={isOpen && highlightedIndex === index} style={{ '--row-index': index }}>
        <span className="sr-catalog-select__row">
          {item.label}
          {item === selectedItem && <span className="sr-catalog-select__check"><Check size={13} strokeWidth={2.6} aria-hidden="true" /></span>}
        </span>
      </li>)}
    </ul>
  </div>;
}
