import { Link } from 'react-router-dom'

export default function MadeUp({ side }) {
  return (
    <div className="made-up">
      {side === 'owner'
        ? <><span>Preview with made-up people. Sign in with <b className="num">98300 22334</b></span><Link to="/team">See your team’s side</Link></>
        : <><span>Your team’s page, with made-up people. Only your team can open it.</span><Link to="/account">See the customer’s side</Link><a href="#home">Back to the website</a></>}
    </div>
  )
}
