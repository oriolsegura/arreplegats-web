import React, { Component } from "react";
import { NavLink } from "react-router-dom";
import CastellCard from "../components/CastellCard";
import castells_map from "../data/castells-top.json";

class MillorsCastells extends Component {
	render() {
		const castells = Object.values(castells_map);
		const destacat = castells.find(e => e.destacat);
		const resta = castells.filter(e => e !== destacat);

		return (<>
			<section>
				<h1 className="page-title">Millors Castells</h1>

				{destacat && (
					<article className="castell-destacat" aria-labelledby="castell-destacat-titol">
						<picture>
							{destacat.webp && <source srcSet={destacat.webp} type="image/webp" />}
							<img src={destacat.link} alt={destacat.caption || destacat.name} width="1080" height="1440" />
						</picture>
						<div className="castell-destacat-text">
							<h2 id="castell-destacat-titol">{destacat.name}</h2>
							<p>{destacat.text[0]}</p>
							<NavLink to={`/castells/${destacat.notation}/`}>Saber-ne més</NavLink>
						</div>
					</article>
				)}

				<div className="top-gallery">
					{
						resta.map((e, i) => {
							return <CastellCard
								name={e.name}
								link={e.link}
								webp={e.webp}
								notation={e.notation}
								key={i}
							/>
						})
					}
				</div>
			</section>
		</>);
	}
}

export default MillorsCastells;
