import { arrayMove } from '@dnd-kit/sortable';

export const reorderByIndex = <T,>(items: T[], from: number, to: number) => {
  return arrayMove(items, from, to);
};
