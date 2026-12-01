
import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  IconCalendar,
  IconClock,
  IconBook,
  IconSearch,
  IconRefresh,
  IconChevronDown,
  IconChevronUp,
  IconUsers,
  IconPlayerPlay,
  IconCash,
  IconCloudDownload,
} from '@tabler/icons-react'

import Button from '../../components/ui/Button.jsx'
import Aviso from '../../components/ui/Aviso.jsx'

import {
  listarAulas,
  baixarGravacaoAula,
  sincronizarGravacaoDaily,
} from '../../services/api.js'

import { formatarMoeda } from '../../utils/formatadores.js'

import './PerfilHistoricoProfessorPage.css'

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

function obterDataHora(aula) {
  if (!aula.data) return 0

  return new Date(
    `${aula.data}T${aula.horario || '00:00:00'}`
  ).getTime()
}

function aulaFinalizada(aula) {
  const inicio = obterDataHora(aula)

  if (!inicio) return false

  const duracao = Number(aula.duracao || 1)

  const fim = inicio + duracao * 60 * 60 * 1000

  return fim < Date.now()
}

export default function PerfilHistoricoProfessorPage() {

  const [aulas, setAulas] = useState([])
  const [carregando, setCarregando] = useState(true)

  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  const [pesquisa, setPesquisa] = useState('')
  const [detalheAberto, setDetalheAberto] = useState(null)

  const [baixandoId, setBaixandoId] = useState(null)
  const [sincronizandoId, setSincronizandoId] = useState(null)

  const carregarHistorico = useCallback(async () => {

    setCarregando(true)
    setErro('')

    try {

      const resultado = await listarAulas()

      setAulas(
        Array.isArray(resultado)
          ? resultado
          : []
      )

    } catch (error) {

      setErro(
        error.message ||
        'Não foi possível carregar suas aulas.'
      )

    } finally {

      setCarregando(false)
    }

  }, [])

  useEffect(() => {
    carregarHistorico()
  }, [carregarHistorico])

  const historico = useMemo(() => {

    return aulas
      .filter(aulaFinalizada)
      .sort(
        (a, b) => obterDataHora(b) - obterDataHora(a)
      )

  }, [aulas])

  const aulasFiltradas = useMemo(() => {

    const termo = pesquisa.trim().toLowerCase()

    if (!termo) return historico

    return historico.filter((aula) =>
      String(aula.materiaNome ?? '')
        .toLowerCase()
        .includes(termo)
    )

  }, [historico, pesquisa])

  const totalRecebidoDisponivel = historico.reduce(
    (total, aula) =>
      total + Number(aula.valorAula ?? 0),
    0
  )

  async function baixarGravacao(aula) {

    setErro('')
    setSucesso('')
    setBaixandoId(aula.id)

    try {

      await baixarGravacaoAula(aula.id)

    } catch (error) {

      setErro(
        error.message ||
        'Não foi possível baixar a gravação.'
      )

    } finally {

      setBaixandoId(null)
    }
  }

  async function sincronizarGravacao(aula) {

    setErro('')
    setSucesso('')
    setSincronizandoId(aula.id)

    try {

      await sincronizarGravacaoDaily(aula.id)

      setSucesso(
        `Gravação da aula de ${aula.materiaNome || 'matéria'} importada para o EnAula. Os alunos já podem atualizar o histórico e baixar o vídeo.`
      )

      await carregarHistorico()

    } catch (error) {

      setErro(
        error.message ||
        'Não foi possível importar a gravação da Daily.'
      )

    } finally {

      setSincronizandoId(null)
    }
  }

  function alternarDetalhes(id) {

    setDetalheAberto((atual) =>
      atual === id ? null : id
    )
  }

  return (
    <section className="historico-professor">

      <header className="historico-professor__cabecalho">

        <div>
          <h1>Histórico de aulas ministradas</h1>

          <p>
            Consulte suas aulas anteriores e acompanhe suas gravações.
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

      <div className="historico-professor__resumo">

        <article>
          <span>Aulas ministradas</span>
          <strong>{historico.length}</strong>
        </article>

        <article>
          <span>Valor cadastrado nas aulas</span>

          <strong>
            {formatarMoeda(totalRecebidoDisponivel)}
          </strong>
        </article>

      </div>

      <label className="historico-professor__pesquisa">

        <IconSearch size={18} />

        <input
          type="search"
          placeholder="Buscar pelo nome da matéria..."
          value={pesquisa}
          onChange={(event) =>
            setPesquisa(event.target.value)
          }
        />

      </label>

      {erro && (
        <div className="historico-professor__erro">
          <Aviso tipo="erro">{erro}</Aviso>
        </div>
      )}

      {sucesso && (
        <div className="historico-professor__erro">
          <Aviso tipo="sucesso">{sucesso}</Aviso>
        </div>
      )}

      {carregando ? (

        <div className="historico-professor__estado">
          Carregando histórico de aulas...
        </div>

      ) : aulasFiltradas.length === 0 ? (

        <div className="historico-professor__vazio">

          <IconBook size={42} />

          <h2>Nenhuma aula encontrada</h2>

          <p>
            Não há aulas ministradas para exibir com o filtro atual.
          </p>

        </div>

      ) : (

        <div className="historico-professor__lista">

          {aulasFiltradas.map((aula) => {

            const aberto = detalheAberto === aula.id

            const gravacaoDisponivel =
              Boolean(aula.gravacaoDisponivel)

            const aulaOnline =
              aula.modalidade === 'ONLINE'

            return (

              <article
                key={aula.id}
                className="historico-professor__item"
              >

                <div className="historico-professor__principal">

                  <div className="historico-professor__icone">
                    <IconBook size={23} />
                  </div>

                  <div className="historico-professor__informacoes">

                    <h2>
                      {aula.materiaNome || 'Matéria não informada'}
                    </h2>

                    <div className="historico-professor__metadados">

                      <span>
                        <IconCalendar size={16} />
                        {formatarData(aula.data)}
                      </span>

                      <span>
                        <IconClock size={16} />
                        {formatarHorario(aula.horario)}
                      </span>

                    </div>

                    <span className="historico-professor__status">
                      Aula ministrada
                    </span>

                  </div>

                  <button
                    type="button"
                    className="historico-professor__detalhes"
                    onClick={() => alternarDetalhes(aula.id)}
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

                  <div className="historico-professor__detalhe">

                    <div>
                      <IconBook size={18} />

                      <span>
                        <strong>Matéria</strong>
                        {aula.materiaNome || 'Não informada'}
                      </span>
                    </div>

                    <div>
                      <IconCalendar size={18} />

                      <span>
                        <strong>Data</strong>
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
                      <IconClock size={18} />

                      <span>
                        <strong>Duração</strong>
                        {aula.duracao
                          ? `${aula.duracao} hora(s)`
                          : 'Não informada'}
                      </span>
                    </div>

                    <div>
                      <IconUsers size={18} />

                      <span>
                        <strong>Formato</strong>

                        {aula.formato === 'GRUPO'
                          ? 'Em grupo'
                          : aula.formato === 'INDIVIDUAL'
                            ? 'Individual'
                            : 'Não informado'}
                      </span>
                    </div>

                    <div>
                      <IconBook size={18} />

                      <span>
                        <strong>Modalidade</strong>

                        {aulaOnline
                          ? 'Online'
                          : aula.modalidade === 'PRESENCIAL'
                            ? 'Presencial'
                            : 'Não informada'}
                      </span>
                    </div>

                    <div>
                      <IconCash size={18} />

                      <span>
                        <strong>Valor cadastrado</strong>

                        {aula.valorAula != null
                          ? formatarMoeda(aula.valorAula)
                          : 'Não informado'}
                      </span>
                    </div>

                    {aulaOnline && !gravacaoDisponivel && (

                      <>
                        <p className="historico-professor__observacao">
                          A gravação ainda não foi importada para o EnAula.
                          Quando a Daily terminar o processamento, clique
                          em verificar/importar.
                        </p>

                        <Button
                          onClick={() => sincronizarGravacao(aula)}
                          disabled={sincronizandoId === aula.id}
                        >

                          <IconCloudDownload size={18} />

                          {sincronizandoId === aula.id
                            ? 'Verificando gravação...'
                            : 'Verificar / importar gravação da Daily'}

                        </Button>
                      </>

                    )}

                    {gravacaoDisponivel && (

                      <Button
                        onClick={() => baixarGravacao(aula)}
                        disabled={baixandoId === aula.id}
                      >

                        <IconPlayerPlay size={18} />

                        {baixandoId === aula.id
                          ? 'Baixando gravação...'
                          : 'Baixar gravação'}

                      </Button>

                    )}

                    {!aulaOnline && (

                      <p className="historico-professor__observacao">
                        Gravação automática disponível somente para aulas online.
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

        <footer className="historico-professor__rodape">

          Exibindo {aulasFiltradas.length} aula(s).

          <span>
            {' '}Ordem: mais recente para mais antiga.
          </span>

        </footer>

      )}

    </section>
  )
}
