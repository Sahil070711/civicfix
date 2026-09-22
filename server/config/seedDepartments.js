const Department = require('../models/Department');

const standardDepartments = [
    {
        name: 'Road Department',
        description: 'Handles potholes, road maintenance, asphalt paving, and damaged sidewalks.'
    },
    {
        name: 'Water Department',
        description: 'Handles water leakage, pipeline repairs, contaminated supply, and drainage overflow.'
    },
    {
        name: 'Electricity Department',
        description: 'Handles broken street lights, electrical poles, transformer issues, and power wiring.'
    },
    {
        name: 'Sanitation Department',
        description: 'Handles garbage pile clearance, waste dumping, public bins, and street sweeping.'
    },
    {
        name: 'Traffic & Transport Department',
        description: 'Handles malfunctioning traffic signals, road signs, zebra crossings, and traffic hazards.'
    },
    {
        name: 'Public Health & Drainage Department',
        description: 'Handles open sewage, clogged storm drains, stagnant water, and pest fumigation.'
    }
];

const seedDepartments = async () => {
    try {
        for (const dept of standardDepartments) {
            const exists = await Department.findOne({
                name: new RegExp(`^${dept.name.replace('&', '\\&')}$`, 'i')
            });
            if (!exists) {
                await Department.create(dept);
                console.log(`[Department Seeder] Created department: ${dept.name}`);
            }
        }
    } catch (error) {
        console.error('[Department Seeder] Error seeding departments:', error.message);
    }
};

module.exports = { seedDepartments, standardDepartments };
