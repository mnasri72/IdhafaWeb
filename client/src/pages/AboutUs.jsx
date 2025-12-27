import { BookOpen, Users, Briefcase, Target, Award, Globe, MessageCircle, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

const AboutUs = () => {
    const services = [
        {
            icon: <BookOpen className="w-8 h-8" />,
            title: "Formations Professionnelles",
            description: "Des formations de qualité dans divers domaines : développement web, marketing digital, gestion de projet, communication, et bien plus encore. Nos formations sont dispensées par des experts reconnus et adaptées aux besoins du marché tunisien et international."
        },
        {
            icon: <Users className="w-8 h-8" />,
            title: "Mise en Relation Formateurs-Entreprises",
            description: "Notre plateforme facilite la connexion entre formateurs qualifiés et entreprises en quête de compétences. Trouvez le formateur idéal pour vos besoins ou proposez vos services en tant que formateur professionnel."
        },
        {
            icon: <Briefcase className="w-8 h-8" />,
            title: "Appels d'Offres",
            description: "Un espace dédié aux appels d'offres de formation. Les entreprises publient leurs besoins, les formateurs y répondent avec leurs propositions. Un système transparent et efficace pour tous."
        },
        {
            icon: <Target className="w-8 h-8" />,
            title: "Accompagnement Personnalisé",
            description: "Nous offrons un accompagnement sur mesure pour les étudiants, stagiaires et professionnels souhaitant développer leurs compétences et faire évoluer leur carrière."
        },
        {
            icon: <Award className="w-8 h-8" />,
            title: "Certifications",
            description: "À l'issue de nos formations, obtenez des certificats reconnus qui valorisent vos compétences sur le marché de l'emploi."
        },
        {
            icon: <MessageCircle className="w-8 h-8" />,
            title: "Messagerie Intégrée",
            description: "Communiquez directement avec les formateurs et les entreprises grâce à notre système de messagerie intégré. Négociez, posez vos questions et organisez vos collaborations facilement."
        }
    ];

    const values = [
        "Excellence dans la formation",
        "Innovation pédagogique",
        "Accessibilité pour tous",
        "Accompagnement personnalisé",
        "Partenariats de confiance",
        "Développement continu"
    ];

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
            {/* Hero Section */}
            <section className="relative bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white py-20 overflow-hidden">
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute top-20 left-10 w-72 h-72 bg-white rounded-full blur-3xl"></div>
                    <div className="absolute bottom-10 right-20 w-96 h-96 bg-indigo-400 rounded-full blur-3xl"></div>
                </div>

                <div className="container mx-auto px-4 relative z-10">
                    <div className="max-w-4xl mx-auto text-center">
                        <h1 className="text-4xl md:text-5xl font-bold mb-6">
                            Qui Sommes-Nous ?
                        </h1>
                        <p className="text-xl md:text-2xl text-blue-100 leading-relaxed">
                            AL-IDHAFA est votre partenaire de confiance pour la formation professionnelle,
                            le développement des compétences et la mise en relation entre formateurs et entreprises en Tunisie.
                        </p>
                    </div>
                </div>
            </section>

            {/* About Section */}
            <section className="py-16 px-4">
                <div className="container mx-auto max-w-6xl">
                    <div className="grid md:grid-cols-2 gap-12 items-center">
                        <div>
                            <h2 className="text-3xl font-bold text-gray-900 mb-6">
                                Notre Mission
                            </h2>
                            <p className="text-lg text-gray-600 leading-relaxed mb-6">
                                Fondée avec la vision de démocratiser l'accès à une formation de qualité,
                                <strong> AL-IDHAFA</strong> (الإضافة) s'engage à être un acteur majeur dans le développement
                                des compétences professionnelles en Tunisie.
                            </p>
                            <p className="text-lg text-gray-600 leading-relaxed mb-6">
                                Notre plateforme innovante met en relation les meilleurs formateurs avec les entreprises
                                et les particuliers qui cherchent à acquérir de nouvelles compétences ou à perfectionner
                                leurs connaissances existantes.
                            </p>
                            <p className="text-lg text-gray-600 leading-relaxed">
                                Que vous soyez une entreprise cherchant à former vos équipes, un professionnel souhaitant
                                évoluer dans votre carrière, ou un formateur expert désirant partager vos connaissances,
                                AL-IDHAFA est là pour vous accompagner.
                            </p>
                        </div>
                        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-8">
                            <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                                <Globe className="w-6 h-6 text-blue-600" />
                                Nos Valeurs
                            </h3>
                            <ul className="space-y-4">
                                {values.map((value, index) => (
                                    <li key={index} className="flex items-center gap-3">
                                        <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                                        <span className="text-gray-700 font-medium">{value}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* Services Section */}
            <section className="py-16 px-4 bg-gray-50">
                <div className="container mx-auto max-w-6xl">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl font-bold text-gray-900 mb-4">
                            Nos Services
                        </h2>
                        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                            Découvrez l'ensemble des services que nous proposons pour accompagner
                            votre développement professionnel.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {services.map((service, index) => (
                            <div
                                key={index}
                                className="bg-white rounded-xl p-6 shadow-sm hover:shadow-lg transition-all duration-300 border border-gray-100"
                            >
                                <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white mb-4">
                                    {service.icon}
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 mb-3">
                                    {service.title}
                                </h3>
                                <p className="text-gray-600 leading-relaxed">
                                    {service.description}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Stats Section */}
            <section className="py-16 px-4">
                <div className="container mx-auto max-w-6xl">
                    <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-10 text-white">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
                            <div>
                                <div className="text-4xl md:text-5xl font-bold mb-2">500+</div>
                                <div className="text-blue-100">Formations Dispensées</div>
                            </div>
                            <div>
                                <div className="text-4xl md:text-5xl font-bold mb-2">100+</div>
                                <div className="text-blue-100">Formateurs Experts</div>
                            </div>
                            <div>
                                <div className="text-4xl md:text-5xl font-bold mb-2">50+</div>
                                <div className="text-blue-100">Entreprises Partenaires</div>
                            </div>
                            <div>
                                <div className="text-4xl md:text-5xl font-bold mb-2">2000+</div>
                                <div className="text-blue-100">Apprenants Formés</div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Contact CTA Section */}
            <section className="py-16 px-4 bg-gray-50">
                <div className="container mx-auto max-w-4xl text-center">
                    <h2 className="text-3xl font-bold text-gray-900 mb-6">
                        Prêt à Commencer ?
                    </h2>
                    <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
                        Rejoignez la communauté AL-IDHAFA et découvrez comment nous pouvons vous aider
                        à atteindre vos objectifs professionnels.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <Link
                            to="/formations"
                            className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold shadow-md hover:shadow-lg"
                        >
                            Découvrir les Formations
                        </Link>
                        <Link
                            to="/register"
                            className="px-8 py-3 bg-white text-blue-600 border-2 border-blue-600 rounded-lg hover:bg-blue-50 transition font-semibold"
                        >
                            Créer un Compte
                        </Link>
                    </div>
                </div>
            </section>

            {/* Contact Info */}
            <section className="py-12 px-4 border-t border-gray-200">
                <div className="container mx-auto max-w-4xl">
                    <div className="grid md:grid-cols-3 gap-8 text-center">
                        <div>
                            <h4 className="font-bold text-gray-900 mb-2">📍 Adresse</h4>
                            <p className="text-gray-600">Avenue Habib Bourguiba, Kasserine 1200, Tunisie</p>
                        </div>
                        <div>
                            <h4 className="font-bold text-gray-900 mb-2">📧 Email</h4>
                            <p className="text-gray-600">idhafa@idhafa.com</p>
                        </div>
                        <div>
                            <h4 className="font-bold text-gray-900 mb-2">📞 Téléphone</h4>
                            <p className="text-gray-600">+216 40 40 99 66</p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default AboutUs;
