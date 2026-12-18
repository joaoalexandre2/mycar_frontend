import {
    LayoutDashboard,
    Users,
    Car,
    Wrench,
    Package,
    Scale,
    Lightbulb,
    ClipboardList,
    CalendarDays,
    Building2,
    Settings,
    Settings2,
    CircleDollarSign,
    Gauge,
    FileWarning,
    ShieldCheck,
    Wallet,
    TriangleAlert,
    FileText,
    ClipboardCheck,
    CircleDot,
    Container,
    Snowflake,
    LogOut,
    X,
  } from "lucide-react";
  import { useEffect, useRef } from "react";
  import { NavLink, useNavigate } from "react-router-dom";
  import { useAuth } from "../../hooks/useAuth";
  import { useTelaGrande } from "../../hooks/useTelaGrande";
  import { Avatar } from "./Avatar";
  import { SeletorDeMycar } from "./SeletorDeMycar";
  import { ehConta, perfilDe } from "../../utils/perfil";
  import { ehAdministradorOuGestor, podeVerMenu } from "../../utils/permissoes";

  interface SidebarProps {
    aberta: boolean;
    aoFechar: () => void;
  }

  interface SidebarItemProps {
    icon: React.ReactNode;
    label: string;
    to: string;
    aoNavegar: () => void;
  }

  export function Sidebar({ aberta, aoFechar }: SidebarProps) {
    const { usuario, sair } = useAuth();
    const navigate = useNavigate();
    const perfil = perfilDe(usuario);
    const telaGrande = useTelaGrande();
    const botaoFechar = useRef<HTMLButtonElement>(null);
    const fecharRef = useRef(aoFechar);

    // Fechado, o menu só está deslocado para fora da tela: sem `inert` o teclado
    // ainda entraria nos links invisíveis.
    const escondida = !aberta && !telaGrande;

    useEffect(() => {
      fecharRef.current = aoFechar;
    });

    // Menu aberto no celular: o foco vai para dentro, Esc fecha e o foco volta
    // para o botão que abriu.
    useEffect(() => {
      if (!aberta || telaGrande) {
        return;
      }

      const abridor = document.activeElement as HTMLElement | null;
      botaoFechar.current?.focus();

      function aoTeclar(evento: KeyboardEvent) {
        if (evento.key === "Escape") {
          fecharRef.current();
        }
      }

      document.addEventListener("keydown", aoTeclar);

      return () => {
        document.removeEventListener("keydown", aoTeclar);
        abridor?.focus();
      };
    }, [aberta, telaGrande]);

    async function handleLogout() {
      await sair();
      navigate("/login", { replace: true });
    }

    return (
      <>
        {aberta && (
          <div
            aria-hidden="true"
            className="fixed inset-0 z-30 bg-black/50 md:hidden"
            onClick={aoFechar}
          />
        )}

        <aside
          id="menu-lateral"
          inert={escondida}
          className={`print:hidden fixed inset-y-0 left-0 z-40 flex w-[250px] flex-col bg-gray-900 px-4 py-6 text-white transition-transform duration-200 md:translate-x-0 ${
            aberta ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {/* Logo */}
          <div className="flex shrink-0 items-center justify-between gap-3 px-2 pb-8">
            <div className="flex items-center gap-3">
              <div
                data-logo
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 font-bold"
              >
                M
              </div>

              <div className="flex flex-col leading-tight">
                <span className="text-xl font-bold">
                  MyCar
                </span>

                <SeletorDeMycar perfil={perfil} />
              </div>
            </div>

            <button
              ref={botaoFechar}
              type="button"
              onClick={aoFechar}
              title="Fechar menu"
              aria-label="Fechar menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-800 hover:text-white md:hidden"
            >
              <X size={18} />
            </button>
          </div>

          {/* Menu */}
          <nav aria-label="Principal" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
            <p className="mb-2 px-2 text-xs font-bold tracking-widest text-gray-400">
              MENU
            </p>

            {perfil === "estetica" ? (
              <>
                <SidebarItem to="/estetica" icon={<Car size={19} />} label="Pátio" aoNavegar={aoFechar} />
                <SidebarItem to="/estetica/placas" icon={<ClipboardList size={19} />} label="Histórico por placa" aoNavegar={aoFechar} />
                <SidebarItem to="/estetica/servicos" icon={<Package size={19} />} label="Serviços e pacotes" aoNavegar={aoFechar} />
                <SidebarItem to="/estetica/financeiro" icon={<CircleDollarSign size={19} />} label="Financeiro" aoNavegar={aoFechar} />
              </>
            ) : ehConta(perfil) ? (
              <>
                <SidebarItem
                  to="/"
                  icon={<LayoutDashboard size={19} />}
                  label="Início"
                  aoNavegar={aoFechar}
                />

                {(perfil !== "frota" || podeVerMenu(usuario, "veiculos")) && (
                  <SidebarItem
                    to="/veiculos"
                    icon={<Car size={19} />}
                    label={perfil === "frota" ? "Veículos da frota" : "Meus veículos"}
                    aoNavegar={aoFechar}
                  />
                )}

                {perfil === "frota" && podeVerMenu(usuario, "agenda") && (
                  <SidebarItem
                    to="/agenda"
                    icon={<CalendarDays size={19} />}
                    label="Agenda"
                    aoNavegar={aoFechar}
                  />
                )}

                {perfil === "frota" && (
                  <SidebarItem
                    to="/frota/ocorrencias"
                    icon={<TriangleAlert size={19} />}
                    label="Ocorrências"
                    aoNavegar={aoFechar}
                  />
                )}

                {perfil === "frota" && (
                  <SidebarItem
                    to="/frota/refrigeracao"
                    icon={<Snowflake size={19} />}
                    label="Refrigeração"
                    aoNavegar={aoFechar}
                  />
                )}

                {perfil === "frota" && (
                  <SidebarItem
                    to="/frota/pneus"
                    icon={<CircleDot size={19} />}
                    label="Pneus"
                    aoNavegar={aoFechar}
                  />
                )}

                {perfil === "frota" && (
                  <SidebarItem
                    to="/frota/implementos"
                    icon={<Container size={19} />}
                    label="Implementos"
                    aoNavegar={aoFechar}
                  />
                )}

                {perfil === "frota" && podeVerMenu(usuario, "cadastros") && (
                  <SidebarItem
                    to="/frota/cadastros"
                    icon={<Building2 size={19} />}
                    label="Motoristas e centros"
                    aoNavegar={aoFechar}
                  />
                )}

                {perfil === "frota" && ehAdministradorOuGestor(usuario) && (
                  <SidebarItem
                    to="/frota/configuracoes"
                    icon={<Settings2 size={19} />}
                    label="Gestão da frota"
                    aoNavegar={aoFechar}
                  />
                )}

                {perfil === "frota" && ehAdministradorOuGestor(usuario) && (
                  <SidebarItem
                    to="/frota/painel"
                    icon={<Gauge size={19} />}
                    label="Painel da frota"
                    aoNavegar={aoFechar}
                  />
                )}

                {perfil === "frota" && ehAdministradorOuGestor(usuario) && (
                  <SidebarItem
                    to="/frota/multas"
                    icon={<FileWarning size={19} />}
                    label="Multas"
                    aoNavegar={aoFechar}
                  />
                )}

                {perfil === "frota" && ehAdministradorOuGestor(usuario) && (
                  <SidebarItem
                    to="/frota/financeiro"
                    icon={<Wallet size={19} />}
                    label="Financeiro"
                    aoNavegar={aoFechar}
                  />
                )}

                {perfil === "frota" && ehAdministradorOuGestor(usuario) && (
                  <SidebarItem
                    to="/frota/relatorios"
                    icon={<FileText size={19} />}
                    label="Relatórios"
                    aoNavegar={aoFechar}
                  />
                )}

                {perfil === "frota" && ehAdministradorOuGestor(usuario) && (
                  <SidebarItem
                    to="/frota/checklists"
                    icon={<ClipboardCheck size={19} />}
                    label="Checklists"
                    aoNavegar={aoFechar}
                  />
                )}

                <SidebarItem
                  to="/servicos"
                  icon={<Wrench size={19} />}
                  label="Serviços"
                  aoNavegar={aoFechar}
                />

                <SidebarItem
                  to="/pecas"
                  icon={<Package size={19} />}
                  label="Peças"
                  aoNavegar={aoFechar}
                />

                <SidebarItem
                  to="/ficha-tecnica"
                  icon={<ClipboardList size={19} />}
                  label="Ficha técnica"
                  aoNavegar={aoFechar}
                />

                <SidebarItem
                  to="/comparador"
                  icon={<Scale size={19} />}
                  label="Comparador"
                  aoNavegar={aoFechar}
                />
              </>
            ) : (
              <>
                <SidebarItem
                  to="/"
                  icon={<LayoutDashboard size={19} />}
                  label="Dashboard"
                  aoNavegar={aoFechar}
                />

                <SidebarItem
                  to="/clientes"
                  icon={<Users size={19} />}
                  label="Clientes"
                  aoNavegar={aoFechar}
                />

                <SidebarItem
                  to="/veiculos"
                  icon={<Car size={19} />}
                  label="Veículos"
                  aoNavegar={aoFechar}
                />

                <SidebarItem
                  to="/ordens-servico"
                  icon={<ClipboardList size={19} />}
                  label="Ordens de serviço"
                  aoNavegar={aoFechar}
                />

                <SidebarItem
                  to="/manutencoes"
                  icon={<Wrench size={19} />}
                  label="Manutenções"
                  aoNavegar={aoFechar}
                />
              </>
            )}

            <p className="mb-2 mt-7 px-2 text-xs font-bold tracking-widest text-gray-400">
              SISTEMA
            </p>

            <SidebarItem
              to="/sugestoes"
              icon={<Lightbulb size={19} />}
              label="Sugestões"
              aoNavegar={aoFechar}
            />

            <SidebarItem
              to="/configuracoes"
              icon={<Settings size={19} />}
              label="Configurações"
              aoNavegar={aoFechar}
            />

            {usuario?.admin && (
              <SidebarItem
                to="/admin"
                icon={<ShieldCheck size={19} />}
                label="Administração"
                aoNavegar={aoFechar}
              />
            )}
          </nav>

          {/* Usuário */}
          <div className="mt-auto shrink-0 border-t border-gray-800 pt-4">
            <div className="flex items-center gap-3 px-2">
              <Avatar nome={usuario?.name} foto={usuario?.foto} />

              <div className="flex min-w-0 flex-col">
                <strong className="truncate text-xs">
                  {usuario?.name ?? "Usuário"}
                </strong>

                {/* Cortado com reticências quando não cabe; o title mostra o e-mail inteiro. */}
                <span
                  className="truncate text-xs text-gray-400"
                  title={usuario?.email || undefined}
                >
                  {usuario?.email ?? ""}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                title="Sair"
                aria-label="Sair"
                className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-800 hover:text-white"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </aside>
      </>
    );
  }

  function SidebarItem({
    icon,
    label,
    to,
    aoNavegar,
  }: SidebarItemProps) {
    return (
      <NavLink
        to={to}
        end={to === "/"}
        onClick={aoNavegar}
        className={({ isActive }) =>
          `flex h-11 w-full shrink-0 items-center gap-3 rounded-lg px-3 text-sm transition ${
            isActive
              ? "bg-blue-600 text-white"
              : "text-gray-400 hover:bg-gray-800 hover:text-white"
          }`
        }
      >
        {icon}

        <span>{label}</span>
      </NavLink>
    );
  }
