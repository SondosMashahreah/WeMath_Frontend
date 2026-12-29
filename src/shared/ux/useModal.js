import {useLayoutEffect} from 'react';

// Native modal dialogs keep Tab inside the top dialog, including nested confirmations.
export function useModal(ref) {
  useLayoutEffect(() => {
    const node = ref.current;
    const previous = document.activeElement;
    if (!node.open) node.showModal();
    node.querySelector('[data-initial-focus]')?.focus({preventScroll:true});
    return () => {
      node.close();
      if (previous?.isConnected && previous !== document.body) previous.focus({preventScroll:true});
    };
  }, [ref]);
}
