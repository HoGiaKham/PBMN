"use client";

import { MiniPresence } from "@/components/common/animations/MiniPresence";
import { LuX as Close } from "react-icons/lu";
import clsx from "clsx";
import { ChatMemberSummary } from "@/features/chat-internal/types/chat-internal.types";

interface CreateGroupModalProps {
  open: boolean;
  groupName: string;
  onGroupNameChange: (value: string) => void;
  searchTerm: string;
  onSearchTermChange: (value: string) => void;
  members: ChatMemberSummary[];
  selectedIds: string[];
  onToggleMember: (id: string) => void;
  isLoading: boolean;
  onSubmit: () => void;
  onClose: () => void;
}

export default function CreateGroupModal({
  open,
  groupName,
  onGroupNameChange,
  searchTerm,
  onSearchTermChange,
  members,
  selectedIds,
  onToggleMember,
  isLoading,
  onSubmit,
  onClose,
}: CreateGroupModalProps) {
  return (
    <>
      {/* Overlay - tách riêng để luôn có fade-in */}
      <MiniPresence isOpen={open}>
        {({ state, onTransitionEnd }) => (
          <div
            className={clsx("presence-fade motion-item fixed inset-0 bg-black/70 z-[280]", {
              "presence-fade--enter": state === "enter",
              "presence-fade--exit": state === "exit",
            })}
            style={{ opacity: state === "enter" ? 0.45 : 0 }}
            onTransitionEnd={onTransitionEnd}
            onClick={onClose}
          />
        )}
      </MiniPresence>

      {/* Modal content */}
      <MiniPresence isOpen={open} initialOpen={false}>
        {({ state, onTransitionEnd }) => (
          <div className="fixed inset-0 z-[281] flex items-center justify-center px-4">
            <div
              className={clsx(
                "presence-scale motion-item w-full max-w-lg rounded-xl bg-white shadow-2xl border border-line overflow-hidden",
                {
                  "presence-scale--enter": state === "enter",
                  "presence-scale--exit": state === "exit",
                }
              )}
              onTransitionEnd={onTransitionEnd}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-line">
                <h3 className="text-sm font-semibold text-gray-800">Tạo nhóm chat mới</h3>
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-full hover:bg-slate-100 transition-colors"
                >
                  <Close size={16} />
                </button>
              </div>
              <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-600">Tên nhóm</label>
                  <input
                    value={groupName}
                    onChange={(event) => onGroupNameChange(event.target.value)}
                    placeholder="Nhập tên nhóm"
                    className="w-full border border-line rounded-md px-3 py-2 text-sm focus:outline-primary"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-600">Thành viên</label>
                  <input
                    value={searchTerm}
                    onChange={(event) => onSearchTermChange(event.target.value)}
                    placeholder="Tìm kiếm nhân viên..."
                    className="w-full border border-line rounded-md px-3 py-2 text-sm focus:outline-primary"
                  />
                  <div className="border border-line rounded-md max-h-60 overflow-y-auto divide-y divide-line">
                    {isLoading ? (
                      <div className="px-3 py-2 text-xs text-gray-400">Đang tải...</div>
                    ) : members.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-gray-400">
                        Không tìm thấy nhân viên
                      </div>
                    ) : (
                      members.map((member) => {
                        const checked = selectedIds.includes(member.id);
                        return (
                          <label
                            key={member.id}
                            className={clsx(
                              "flex items-center gap-3 px-3 py-2 text-sm cursor-pointer",
                              "hover:bg-primary-bg/40",
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleMember(member.id)}
                              className="h-4 w-4 rounded border-line accent-primary"
                            />
                            <div className="flex flex-col">
                              <span className="font-medium text-gray-800">
                                {member.fullName || member.username}
                              </span>
                              {member.fullName && (
                                <span className="text-xs text-gray-500">@{member.username}</span>
                              )}
                            </div>
                          </label>
                        );
                      })
                    )}
                  </div>
                  <div className="text-xs text-gray-500">
                    Đã chọn: {selectedIds.length} thành viên
                  </div>
                </div>
              </div>
              <div className="px-4 py-3 border-t border-line flex justify-end gap-2 bg-slate-50">
                <button
                  onClick={onClose}
                  className="px-3 py-2 text-sm rounded-md border border-line text-gray-600 hover:bg-white"
                >
                  Hủy
                </button>
                <button
                  onClick={onSubmit}
                  className="px-3 py-2 text-sm rounded-md bg-primary text-white hover:bg-primary/90 disabled:bg-gray-200 disabled:text-gray-400"
                  disabled={!groupName.trim() || !selectedIds.length}
                >
                  Tạo nhóm
                </button>
              </div>
            </div>
          </div>
        )}
      </MiniPresence>
    </>
  );
}

