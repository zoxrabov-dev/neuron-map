import React, { useState } from 'react';
import type { User } from './types';
import { save } from '../api/save';
interface Props<T> extends Base { user: User; onDone?: (x: number) => void; list: Map<string, Set<number>> }
export type Kind = 'a' | 'b';
export enum Color { Red, Green }
const useX = <T,>(x: T): T => x;
export const Card: React.FC<Props<string>> = ({ user, onDone }) => {
  const [open, setOpen] = useState<boolean>(false);
  const go = async (): Promise<void> => { await save<User>(user.id, { name: user.name }); onDone?.(1); };
  return (
    <div className="card big" id="main-card" onClick={() => setOpen(!open)}>
      It's {user.name} <b>don't</b>
      {open && <Modal title="Sil?" onClose={go}><Icon.Close size={2} /></Modal>}
    </div>
  );
};
function parse(x: string): { a: number } | null { return { a: 1 }; }
export function useAll(a: number, b?: string, ...c: string[]) { return parse(b!) as Kind; }
