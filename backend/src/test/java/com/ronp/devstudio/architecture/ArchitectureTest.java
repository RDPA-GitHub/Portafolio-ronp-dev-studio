package com.ronp.devstudio.architecture;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

/** Reglas de la arquitectura hexagonal que se verifican en cada build (ver BACKEND_ARCHITECTURE.md). */
@AnalyzeClasses(packages = "com.ronp.devstudio", importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {

    private static final String[] FRAMEWORKS = {
        "org.springframework..", "jakarta.persistence..", "jakarta.servlet..", "tools.jackson..", "com.fasterxml.jackson..",
        "org.hibernate.."
    };

    @ArchTest
    static final ArchRule domainIsPureJava = noClasses()
            .that().resideInAPackage("..modules..domain..")
            .should().dependOnClassesThat().resideInAnyPackage(FRAMEWORKS)
            .because("el dominio no depende de frameworks, HTTP ni persistencia");

    @ArchTest
    static final ArchRule domainDoesNotKnowOuterLayers = noClasses()
            .that().resideInAPackage("..modules..domain..")
            .should().dependOnClassesThat().resideInAnyPackage("..application..", "..infrastructure..");

    @ArchTest
    static final ArchRule applicationIsFrameworkFree = noClasses()
            .that().resideInAPackage("..modules..application..")
            .should().dependOnClassesThat().resideInAnyPackage(FRAMEWORKS)
            .because("los casos de uso se ensamblan en infrastructure.configuration");

    @ArchTest
    static final ArchRule applicationDoesNotKnowAdapters = noClasses()
            .that().resideInAPackage("..modules..application..")
            .should().dependOnClassesThat().resideInAPackage("..infrastructure..");

    @ArchTest
    static final ArchRule inboundAdaptersDoNotUseOutboundAdapters = noClasses()
            .that().resideInAPackage("..adapter.in..")
            .should().dependOnClassesThat().resideInAPackage("..adapter.out..")
            .because("los controladores pasan por los casos de uso, nunca por repositorios");

    @ArchTest
    static final ArchRule modulesAreIndependent = slices()
            .matching("com.ronp.devstudio.modules.(*)..")
            .should().notDependOnEachOther()
            .because("la comunicación entre módulos se diseñará explícitamente (puertos o eventos)");

    @ArchTest
    static final ArchRule sharedDoesNotDependOnModules = noClasses()
            .that().resideInAPackage("com.ronp.devstudio.shared..")
            .should().dependOnClassesThat().resideInAPackage("com.ronp.devstudio.modules..");
}
