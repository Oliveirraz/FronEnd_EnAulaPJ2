
import { NavLink } from 'react-router-dom'
import './NavegacaoAbas.css'

// Abas feitas de links: cada aba tem o seu endereço,
// permitindo utilizar os botões voltar e avançar do navegador.
export default function NavegacaoAbas({
  rotulo,
  itens,
  className = '',
}) {
  return (
    <nav
      className={`abas ${className}`.trim()}
      aria-label={rotulo}
    >
      {itens.map(({ para, texto }) => (
        <NavLink
          key={para}
          className="abas__link"
          to={para}
        >
          {texto}
        </NavLink>
      ))}
    </nav>
  )
}
