import { useMemo, useState } from "react";
import type { User } from "@/types/users";
import { Search, MoreVertical, Edit, Copy, Trash2, Users as UsersIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  createColumnHelper,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useTableState } from "@/hooks/useTableState";
import { SortableHeader, VirtualTable } from "@/components/ui/virtual-table";

interface UserListProps {
  users: User[];
  selectedUser: User | null;
  onSelectUser: (user: User) => void;
  onDeleteUser: (user: User) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  currentUser: User | null;
}

const roleDisplayMap: Record<string, string> = {
  Admin: "Admin",
  LabManager: "Lab Manager",
  DataManager: "Data Manager",
  SampleManager: "Sample Manager",
  LabTechnician: "Lab Technician",
  VisitingScientist: "Visiting Scientist",
  Nurse: "Nurse",
  Doctor: "Doctor",
  Billing: "Billing",
  Radiologist: "Radiologist",
  Pharmacist: "Pharmacist",
  ReadOnly: "Read Only",
};

const columnHelper = createColumnHelper<User>();

const UserList = ({
  users,
  selectedUser,
  onSelectUser,
  onDeleteUser,
  searchTerm,
  setSearchTerm,
  canCreate,
  canEdit,
  canDelete,
  currentUser,
}: UserListProps) => {
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const ts = useTableState("users");

  const filteredUsers = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    if (!needle) return users;
    return users.filter((u) => {
      const name = String(u.name || "").toLowerCase();
      const email = String(u.email || "").toLowerCase();
      const role = String(roleDisplayMap[u.role] || u.role || "").toLowerCase();
      return name.includes(needle) || email.includes(needle) || role.includes(needle);
    });
  }, [users, searchTerm]);

  const handleCopyUser = (user: User) => {
    if (!canCreate) return;
    onSelectUser({
      ...user,
      id: "",
      name: `${user.name} (Copy)`,
      email: "",
      permissions: JSON.parse(JSON.stringify(user.permissions)),
      allowedFields: user.allowedFields ? [...user.allowedFields] : undefined,
      allowedFieldChoices: user.allowedFieldChoices ? { ...user.allowedFieldChoices } : undefined,
    });
  };

  const columns = useMemo(
    () => [
      columnHelper.accessor("name", {
        header: ({ column }) => <SortableHeader label="Name" column={column} />,
        cell: (info) => {
          const user = info.row.original;
          return (
            <span>
              {info.getValue()} {currentUser?.id === user.id ? <span className="text-foreground/40">(You)</span> : null}
            </span>
          );
        },
        size: undefined,
        minSize: 150,
        maxSize: 400,
        enableColumnFilter: false,
      }),
      columnHelper.accessor("role", {
        header: ({ column }) => <SortableHeader label="User Role" column={column} />,
        cell: (info) => roleDisplayMap[info.getValue()] || info.getValue(),
        size: undefined,
        minSize: 120,
        maxSize: 200,
        enableColumnFilter: false,
      }),
      columnHelper.accessor("status", {
        header: ({ column }) => <SortableHeader label="Status" column={column} />,
        cell: (info) => (
          <div className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${info.getValue() === "Active" ? "bg-green-600" : "bg-gray-400"}`} />
            <span>{info.getValue()}</span>
          </div>
        ),
        size: undefined,
        minSize: 80,
        maxSize: 120,
        enableColumnFilter: false,
      }),
      columnHelper.display({
        id: "actions",
        header: "Actions",
        size: undefined,
        minSize: 80,
        maxSize: 100,
        enableSorting: false,
        enableColumnFilter: false,
        cell: (info) => {
          const user = info.row.original;
          return (
            <div className="flex justify-center" onClick={(e) => e.stopPropagation()}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-6 w-6">
                    <MoreVertical className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-32 p-0 overflow-hidden">
                  <DropdownMenuItem
                    className="rounded-none text-[11px] cursor-pointer px-2 py-1"
                    onClick={() => {
                      if (canEdit) onSelectUser(user);
                    }}
                    disabled={!canEdit}
                  >
                    <Edit size={12} className="mr-2" /> Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="rounded-none text-[11px] cursor-pointer px-2 py-1"
                    onClick={() => handleCopyUser(user)}
                    disabled={!canCreate}
                  >
                    <Copy size={12} className="mr-2" /> Copy
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="rounded-none text-[11px] cursor-pointer px-2 py-1 text-red-600 focus:text-red-600"
                    onClick={() => {
                      if (canDelete) setUserToDelete(user);
                    }}
                    disabled={!canDelete}
                  >
                    <Trash2 size={12} className="mr-2" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      }),
    ],
    [canCreate, canDelete, canEdit, currentUser, onSelectUser]
  );

  const table = useReactTable({
    data: filteredUsers,
    columns,
    state: { sorting: ts.sorting, columnSizing: ts.columnSizing, columnVisibility: ts.columnVisibility, columnOrder: ts.columnOrder },
    onSortingChange: ts.setSorting,
    onColumnSizingChange: ts.setColumnSizing,
    onColumnVisibilityChange: ts.setColumnVisibility,
    onColumnOrderChange: ts.setColumnOrder,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    columnResizeMode: "onChange",
    enableColumnResizing: true,
  });

  return (
    <div className="h-full flex flex-col min-h-0">
      <div className="flex-shrink-0 px-4 py-2 min-h-[41px] border-b border-gray-300 bg-gray-100 flex items-center justify-between">
        <div className="flex items-center">
          <UsersIcon className="mr-2 w-4 h-4 text-gray-700" />
          <h3 className="font-medium uppercase text-gray-700 text-[11px]">User List</h3>
        </div>
        <div className="w-[240px] relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            className="h-7 pl-8 text-[11px] bg-muted/40 border-input focus:border-primary/30"
            placeholder="Search users..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden border border-gray-200">
        <VirtualTable
          table={table}
          columnCount={columns.length}
          emptyMessage="No users found"
          minHeight="100%"
          maxHeight="100%"
          onRowClick={onSelectUser}
          rowClassName={(row) => (selectedUser?.id && row.id === selectedUser.id ? "bg-primary/20" : "")}
        />
      </div>

      {userToDelete && (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
          <div className="bg-white p-4 rounded-md shadow-lg max-w-sm w-full">
            <h3 className="text-[11px] font-bold uppercase text-gray-700 mb-3">Delete User</h3>
            <p className="text-[11px] text-[#333333] mb-4">
              Are you sure you want to delete <strong>{userToDelete.name}</strong>? This action cannot be undone.
            </p>
            <div className="flex gap-2 justify-end">
              <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => setUserToDelete(null)}>Cancel</Button>
              <Button
                size="sm"
                className="h-7 text-[11px] bg-red-600 hover:bg-red-700"
                onClick={() => {
                  onDeleteUser(userToDelete);
                  setUserToDelete(null);
                }}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserList;
