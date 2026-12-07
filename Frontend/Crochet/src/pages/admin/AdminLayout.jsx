
import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Tags,
  Package,
  ShoppingBag,
  Menu,
  X,
  Leaf,
} from "lucide-react";

const navigation = [
  {
    name: "Dashboard",
    path: "/admin",
    icon: LayoutDashboard,
    end: true,
  },
  {
    name: "Categories",
    path: "/admin/categories",
    icon: Tags,
  },
  {
    name: "Products",
    path: "/admin/products",
    icon: Package,
  },
  {
    name: "Orders",
    path: "/admin/orders",
    icon: ShoppingBag,
  },
];

const AdminLayout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Prevent background scrolling while the mobile drawer is open.
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen w-full bg-[#FAF9F6]">

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-[#EAE6DE] bg-white px-4 md:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-md border border-[#EAE6DE] text-[#45443E] transition hover:bg-[#F5F4EF]"
          >
            <Menu size={21} />
          </button>

          <div>
            <p className="font-display text-lg font-semibold text-[#292724]">
              Soft Knot
            </p>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#718365]">
              Admin workspace
            </p>
          </div>
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8EFE4] text-[#5F7355]">
          <Leaf size={19} />
        </div>
      </header>

      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-[#292724]/40 backdrop-blur-[2px] md:hidden"
        />
      )}

      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex h-screen w-[85vw] max-w-72 flex-col border-r border-[#EAE6DE] bg-white transition-transform duration-300 ease-in-out md:sticky md:top-0 md:z-20 md:h-screen md:w-64 md:max-w-none md:shrink-0 md:translate-x-0 ${
            mobileMenuOpen
              ? "translate-x-0"
              : "-translate-x-full"
          }`}
        >
          {/* Brand */}
          <div className="flex min-h-[88px] items-center justify-between border-b border-[#F0EDE7] px-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E8EFE4] text-[#5F7355]">
                <Leaf size={23} strokeWidth={1.7} />
              </div>

              <div>
                <h1 className="font-display text-[19px] font-semibold tracking-tight text-[#292724]">
                  Soft Knot
                </h1>
                <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#718365]">
                  Crochet Studio
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close sidebar"
              className="flex h-9 w-9 items-center justify-center rounded-md text-[#817D75] hover:bg-[#F5F4EF] md:hidden"
            >
              <X size={19} />
            </button>
          </div>

          {/* Navigation */}
          <div className="flex-1 overflow-y-auto px-4 py-6">
            <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A09A90]">
              Workspace
            </p>

            <nav className="space-y-1.5">
              {navigation.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.end}
                    className={({ isActive }) =>
                      `group flex items-center justify-between rounded-md px-3.5 py-3 transition-all duration-200 ${
                        isActive
                          ? "bg-[#E8EFE4] text-[#40533A]"
                          : "text-[#79766F] hover:bg-[#F8F7F3] hover:text-[#292724]"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-3">
                          <Icon
                            size={19}
                            strokeWidth={isActive ? 2 : 1.7}
                          />

                          <span className="text-sm font-medium">
                            {item.name}
                          </span>
                        </span>

                        {isActive && (
                          <span className="h-5 w-1 rounded-md bg-[#5F7355]" />
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            {/* Store information */}
            <div className="mt-8 rounded-md border border-[#EAE6DE] bg-[#FCFBF9] p-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8EFE4] text-[#5F7355]">
                <Leaf size={18} />
              </div>

              <p className="mt-3 text-sm font-semibold text-[#292724]">
                Handmade with love
              </p>

              <p className="mt-1 text-xs leading-5 text-[#817D75]">
                Manage your products and keep every collection beautiful.
              </p>
            </div>
          </div>

          {/* Sidebar footer */}
          <div className="border-t border-[#F0EDE7] p-4">
            <div className="rounded-md bg-[#F7F8F4] px-3 py-3">
              <p className="text-xs font-semibold text-[#45443E]">
                Store administration
              </p>
              <p className="mt-1 text-[11px] text-[#817D75]">
                Soft Knot Crochet
              </p>
            </div>
          </div>
        </aside>

        {/* Main content */}
        <div className="min-w-0 flex-1">
          <main className="min-h-full min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;
