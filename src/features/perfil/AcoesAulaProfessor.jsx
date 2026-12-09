
import { useEffect, useState } from 'react'

import {
  IconVideo,
  IconUpload,
  IconExternalLink,
  IconCheck,
  IconCloudDownload,
} from '@tabler/icons-react'

import Button from '../../components/ui/Button.jsx'
import Aviso from '../../components/ui/Aviso.jsx'

import {
  iniciarAula,
  entrarNaAula,
  enviarGravacaoAula,
  sincronizarGravacaoDaily,
} from '../../services/api.js'

import './AcoesAulaProfessor.css'

const LIMITE_VIDEO = 500 * 1024 * 1024

export default function AcoesAulaProfessor({
  aula,
  onAtualizar,
}) {
  const [iniciando, setIniciando] = useState(false)
  const [entrando, setEntrando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [sincronizando, setSincronizando] = useState(false)

  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  const [salaUrl, setSalaUrl] = useState(aula.salaUrl || '')
  const [arquivo, setArquivo] = useState(null)

  const aulaOnline = aula.modalidade === 'ONLINE'
  const salaCriada = Boolean(aula.salaUrl || salaUrl)

  useEffect(() => {
    if (aula.salaUrl) {
      setSalaUrl(aula.salaUrl)
    }
  }, [aula.salaUrl])

  async function atualizarDados() {
    if (onAtualizar) {
      await onAtualizar()
    }
  }

  async function abrirSala() {
    const janela = window.open('about:blank', '_blank')

    if (!janela) {
      throw new Error(
        'O navegador bloqueou a nova janela. Permita pop-ups para acessar a aula.'
      )
    }

    try {
      const resposta = await entrarNaAula(aula.id)
      const link = resposta?.url

      if (!link) {
        throw new Error(
          'O backend não retornou o link individual da sala.'
        )
      }

      janela.location.href = link

      return link
    } catch (error) {
      janela.close()
      throw error
    }
  }

  async function aoIniciarAula() {
    setErro('')
    setSucesso('')

    if (!aulaOnline) {
      setErro(
        'O início de sala virtual só está disponível para aulas online.'
      )
      return
    }

    setIniciando(true)

    try {
      await iniciarAula(aula.id)

      setSalaUrl('CRIADA')

      try {
        await atualizarDados()
      } catch {
        // A atualização da tela não deve impedir o acesso à sala.
      }

      await abrirSala()

      setSucesso(
        'Aula iniciada! Você entrou na sala como professor.'
      )
    } catch (error) {
      setErro(
        error.message || 'Não foi possível iniciar ou acessar a aula.'
      )
    } finally {
      setIniciando(false)
    }
  }

  async function aoEntrarNaSala() {
    setErro('')
    setSucesso('')
    setEntrando(true)

    try {
      await abrirSala()

      setSucesso('Acesso à sala solicitado com sucesso.')
    } catch (error) {
      setErro(
        error.message || 'Não foi possível entrar na sala.'
      )
    } finally {
      setEntrando(false)
    }
  }

  async function aoSincronizarGravacao() {
    setErro('')
    setSucesso('')
    setSincronizando(true)

    try {
      await sincronizarGravacaoDaily(aula.id)

      setSucesso(
        'Gravação importada com sucesso! O vídeo foi armazenado no MinIO e já pode ser acessado pelos alunos.'
      )

      await atualizarDados()
    } catch (error) {
      setErro(
        error.message ||
          'Não foi possível importar a gravação. Verifique se o Daily já terminou de processar o vídeo e tente novamente.'
      )
    } finally {
      setSincronizando(false)
    }
  }

  function aoSelecionarArquivo(evento) {
    setErro('')
    setSucesso('')

    const selecionado = evento.target.files?.[0]

    if (!selecionado) {
      setArquivo(null)
      return
    }

    if (!['video/mp4', 'video/webm'].includes(selecionado.type)) {
      setArquivo(null)
      evento.target.value = ''

      setErro(
        'Formato inválido. Selecione um vídeo MP4 ou WebM.'
      )

      return
    }

    if (selecionado.size > LIMITE_VIDEO) {
      setArquivo(null)
      evento.target.value = ''

      setErro(
        'O arquivo ultrapassa o limite de 500 MB.'
      )

      return
    }

    setArquivo(selecionado)
  }

  async function aoEnviarGravacao() {
    if (!arquivo) {
      setErro(
        'Selecione o arquivo da gravação antes de enviar.'
      )
      return
    }

    setErro('')
    setSucesso('')
    setEnviando(true)

    try {
      await enviarGravacaoAula(aula.id, arquivo)

      setSucesso(
        'Gravação enviada ao MinIO com sucesso. O sistema realizou a solicitação de notificação aos alunos.'
      )

      setArquivo(null)

      const input = document.getElementById(
        `gravacao-aula-${aula.id}`
      )

      if (input) {
        input.value = ''
      }

      await atualizarDados()
    } catch (error) {
      setErro(
        error.message || 'Não foi possível enviar a gravação.'
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="acoes-aula-professor">

      {erro && (
        <Aviso tipo="erro">
          {erro}
        </Aviso>
      )}

      {sucesso && (
        <Aviso tipo="sucesso">
          {sucesso}
        </Aviso>
      )}

      {aulaOnline && (
        <div className="acoes-aula-professor__sala">

          {!salaCriada ? (
            <Button
              onClick={aoIniciarAula}
              disabled={iniciando || entrando || sincronizando}
            >
              <IconVideo size={18} />

              {iniciando
                ? 'Iniciando aula...'
                : 'Iniciar aula'}
            </Button>
          ) : (
            <Button
              onClick={aoEntrarNaSala}
              disabled={entrando || iniciando}
            >
              <IconVideo size={18} />

              {entrando
                ? 'Acessando sala...'
                : 'Entrar na sala'}

              <IconExternalLink size={16} />
            </Button>
          )}

          {salaCriada && (
            <Button
              onClick={aoSincronizarGravacao}
              disabled={
                sincronizando ||
                enviando ||
                iniciando
              }
            >
              <IconCloudDownload size={18} />

              {sincronizando
                ? 'Importando gravação...'
                : 'Importar gravação do Daily'}
            </Button>
          )}

        </div>
      )}

      <div className="acoes-aula-professor__gravacao">

        <label
          className="acoes-aula-professor__rotulo"
          htmlFor={`gravacao-aula-${aula.id}`}
        >
          <IconUpload size={18} />
          Enviar gravação manualmente
        </label>

        <input
          id={`gravacao-aula-${aula.id}`}
          type="file"
          accept="video/mp4,video/webm"
          onChange={aoSelecionarArquivo}
          disabled={enviando || sincronizando}
        />

        {arquivo && (
          <div className="acoes-aula-professor__arquivo">
            <IconCheck size={18} />
            <span>{arquivo.name}</span>
          </div>
        )}

        <Button
          onClick={aoEnviarGravacao}
          disabled={!arquivo || enviando || sincronizando}
        >
          <IconUpload size={18} />

          {enviando
            ? 'Enviando vídeo...'
            : 'Enviar vídeo ao MinIO'}
        </Button>

        <small>
          Formatos MP4 e WebM. Tamanho máximo de 500 MB.
        </small>

      </div>

    </section>
  )
}
