
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  IconCalendar,
  IconClock,
  IconBook,
  IconUser,
  IconPlayerPlay,
  IconSearch,
  IconRefresh,
  IconChevronDown,
  IconChevronUp,
} from '@tabler/icons-react'

import Button from '../../components/ui/Button.jsx'
import Aviso from '../../components/ui/Aviso.jsx'

import {
  consultarHistoricoAulasAluno,
  baixarGravacaoAula,
} from '../../services/api.js'

import './PerfilHistoricoAlunoPage.css'

function formatarData(data) {
  if (!data) return 'Data não informada'

  const [ano, mes, dia] = String(data).split('-')
  return `${dia}/${mes}/${ano}`
}

function formatarHorario(horario) {
  return horario
    ? String(horario).slice(0, 5)
    : '--:--'
}

function normalizarStatus(status) {
  const valor = String(status ?? '').toUpperCase()

  if (valor === 'CONCLUIDA' || valor === 'CONCLUÍDA') {
    return 'CONCLUÍDA'
  }

  if (valor === 'CANCELADA' || valor === 'CANCELADO') {
    return 'CANCELADA'
  }

  return valor || 'INDEFINIDO'
}

function obterDataHora(item) {
  if (!item.data) return 0

  return new Date(
    `${item.data}T${item.horario || '00:00:00'}`
  ).getTime()
}

export default function PerfilHistoricoAlunoPage() {
  const [aulas, setAulas] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [pesquisa, setPesquisa] = useState('')
  const [statusFiltro, setStatusFiltro] = useState('TODOS')
  const [detalheAberto, setDetalheAberto] = useState(null)
  const [baixandoId, setBaixandoId] = useState(null)

  const carregarHistorico = useCallback(async () => {
    setCarregando(true)
    setErro('')

    try {
      const resultado = await consultarHistoricoAulasAluno()

      const lista = Array.isArray(resultado)
        ? resultado
        : []

      setAulas(
        [...lista].sort(
          (a, b) => obterDataHora(b) - obterDataHora(a)
        )
      )
    } catch (error) {
      setErro(
        error.message ||
          'Não foi possível carregar seu histórico de aulas.'
      )
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    carregarHistorico()
  }, [carregarHistorico])

  const aulasFiltradas = useMemo(() => {
    return aulas.filter((aula) => {
      const status = normalizarStatus(aula.status)

      const correspondeStatus =
        statusFiltro === 'TODOS' ||
        status === statusFiltro

      const texto = [
        aula.materia,
        aula.monitor,
        aula.status,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      const correspondePesquisa =
        texto.includes(pesquisa.trim().toLowerCase())

      return correspondeStatus && correspondePesquisa
    })
  }, [aulas, pesquisa, statusFiltro])

  const concluidas = aulas.filter(
    (aula) => normalizarStatus(aula.status) === 'CONCLUÍDA'
  ).length

  const canceladas = aulas.filter(
    (aula) => normalizarStatus(aula.status) === 'CANCELADA'
  ).length

  async function baixarGravacao(aula) {
    setErro('')
    setBaixandoId(aula.aulaId)

    try {
      await baixarGravacaoAula(aula.aulaId)
    } catch (error) {
      setErro(
        error.message ||
          'Não foi possível acessar a gravação.'
      )
    } finally {
      setBaixandoId(null)
    }
  }

  function alternarDetalhes(id) {
    setDetalheAberto((atual) =>
      atual === id ? null : id
    )
  }

  return (
    <section className="historico-aluno">
      <header className="historico-aluno__cabecalho">
        <div>
          <h1>Histórico de aulas assistidas</h1>
          <p>
            Acompanhe suas aulas, atividades e gravações disponíveis.
          </p>
        </div>

        <Button
          variante="contorno-claro"
          onClick={carregarHistorico}
          disabled={carregando}
        >
          <IconRefresh size={18} />
          Atualizar
        </Button>
      </header>

      <div className="historico-aluno__resumo">
        <article>
          <span>Total de aulas</span>
          <strong>{aulas.length}</strong>
        </article>

        <article>
          <span>Concluídas</span>
          <strong>{concluidas}</strong>
        </article>

        <article>
          <span>Canceladas</span>
          <strong>{canceladas}</strong>
        </article>
      </div>

      <div className="historico-aluno__filtros">
        <label className="historico-aluno__pesquisa">
          <IconSearch size={18} />

          <input
            type="search"
            placeholder="Buscar por matéria ou professor..."
            value={pesquisa}
            onChange={(event) =>
              setPesquisa(event.target.value)
            }
          />
        </label>

        <select
          value={statusFiltro}
          onChange={(event) =>
            setStatusFiltro(event.target.value)
          }
          aria-label="Filtrar aulas por status"
        >
          <option value="TODOS">Todos os status</option>
          <option value="CONCLUÍDA">Concluídas</option>
          <option value="CANCELADA">Canceladas</option>
        </select>
      </div>

      {erro && (
        <div className="historico-aluno__erro">
          <Aviso tipo="erro">{erro}</Aviso>
        </div>
      )}

      {carregando ? (
        <div className="historico-aluno__estado">
          Carregando seu histórico...
        </div>
      ) : aulasFiltradas.length === 0 ? (
        <div className="historico-aluno__vazio">
          <IconBook size={42} />

          <h2>Nenhuma aula encontrada</h2>

          <p>
            Seu histórico ainda não possui aulas para exibir
            com os filtros selecionados.
          </p>
        </div>
      ) : (
        <div className="historico-aluno__lista">
          {aulasFiltradas.map((aula) => {
            const status = normalizarStatus(aula.status)
            const aberto = detalheAberto === aula.aulaId

            return (
              <article
                className="historico-aluno__item"
                key={aula.aulaId}
              >
                <div className="historico-aluno__item-principal">
                  <div className="historico-aluno__icone">
                    <IconBook size={23} />
                  </div>

                  <div className="historico-aluno__informacoes">
                    <h2>{aula.materia || 'Matéria não informada'}</h2>

                    <div className="historico-aluno__metadados">
                      <span>
                        <IconCalendar size={16} />
                        {formatarData(aula.data)}
                      </span>

                      <span>
                        <IconClock size={16} />
                        {formatarHorario(aula.horario)}
                      </span>
                    </div>

                    <span
                      className={`historico-aluno__status historico-aluno__status--${status.toLowerCase()}`}
                    >
                      {status}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="historico-aluno__detalhes"
                    onClick={() => alternarDetalhes(aula.aulaId)}
                    aria-expanded={aberto}
                  >
                    {aberto ? (
                      <>
                        Ocultar
                        <IconChevronUp size={18} />
                      </>
                    ) : (
                      <>
                        Detalhes
                        <IconChevronDown size={18} />
                      </>
                    )}
                  </button>
                </div>

                {aberto && (
                  <div className="historico-aluno__detalhe">
                    <div>
                      <IconUser size={18} />
                      <span>
                        <strong>Professor</strong>
                        {aula.monitor || 'Não informado'}
                      </span>
                    </div>

                    <div>
                      <IconCalendar size={18} />
                      <span>
                        <strong>Data da aula</strong>
                        {formatarData(aula.data)}
                      </span>
                    </div>

                    <div>
                      <IconClock size={18} />
                      <span>
                        <strong>Horário</strong>
                        {formatarHorario(aula.horario)}
                      </span>
                    </div>

                    <div>
                      <IconBook size={18} />
                      <span>
                        <strong>Status</strong>
                        {status}
                      </span>
                    </div>

                    {aula.gravacaoDisponivel &&
                      aula.urlGravacao && (
                        <Button
                          onClick={() => baixarGravacao(aula)}
                          disabled={baixandoId === aula.aulaId}
                        >
                          <IconPlayerPlay size={18} />

                          {baixandoId === aula.aulaId
                            ? 'Baixando gravação...'
                            : 'Baixar gravação'}
                        </Button>
                      )}

                    {!aula.gravacaoDisponivel && (
                      <p className="historico-aluno__gravacao-indisponivel">
                        Gravação não disponível. Ela pode não ter sido
                        enviada ou o prazo de retenção pode ter expirado.
                      </p>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      {!carregando && aulasFiltradas.length > 0 && (
        <footer className="historico-aluno__rodape">
          Exibindo {aulasFiltradas.length} de {aulas.length} aulas.
          <span> Ordem: mais recente para mais antiga.</span>
        </footer>
      )}
    </section>
  )
}
